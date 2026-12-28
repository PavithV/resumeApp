// SPDX-License-Identifier: GPL-3.0-or-later
//! One run of Tectonic.

use std::{
    fmt, fs, io,
    path::{Path, PathBuf},
    time::{Duration, Instant, SystemTime},
};

use tectonic::driver::{OutputFormat, ProcessingSessionBuilder};
use tectonic_bridge_core::{SecuritySettings, SecurityStance};
use tectonic_status_base::{MessageKind, StatusBackend};

use crate::{args::Request, bundle::TracingBundle, messages::note, readable};

const JOB: &str = "main";

pub struct Report {
    pub pages: usize,
    pub missing_characters: usize,
    pub millis: u128,
    pub peak_kb: u64,
}

#[derive(Debug)]
pub enum Failure {
    /// The document could not be typeset
    Latex(String),
    /// The device has no space left
    OutOfSpace,
    /// Missing input files or an unwritable folder
    Io(String),
}

impl Failure {
    /// Part of the contract with the app, see `ExitCodes` in the Kotlin code
    pub fn exit_code(&self) -> u8 {
        match self {
            Failure::Latex(_) => 10,
            Failure::OutOfSpace => 11,
            Failure::Io(_) => 12,
        }
    }

    pub fn io(path: &Path, error: &io::Error) -> Self {
        if is_full(error) {
            Failure::OutOfSpace
        } else {
            Failure::Io(format!("{}: {error}", path.display()))
        }
    }
}

impl fmt::Display for Failure {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Failure::Latex(message) => write!(f, "LaTeX failed: {message}"),
            Failure::OutOfSpace => write!(f, "no space left on the device"),
            Failure::Io(message) => write!(f, "file error: {message}"),
        }
    }
}

fn is_full(error: &io::Error) -> bool {
    matches!(
        error.kind(),
        io::ErrorKind::StorageFull | io::ErrorKind::QuotaExceeded
    )
}

/// Engine messages go to stderr, which the app keeps for the error details.
struct Messages;

impl StatusBackend for Messages {
    fn report(
        &mut self,
        kind: MessageKind,
        args: fmt::Arguments<'_>,
        err: Option<&tectonic_errors::Error>,
    ) {
        if kind != MessageKind::Note {
            note(format_args!("{kind:?}: {args}"));
        }
        if let Some(err) = err {
            note(format_args!("  {err:#}"));
        }
    }

    fn dump_error_logs(&mut self, output: &[u8]) {
        note(format_args!("{}", String::from_utf8_lossy(output)));
    }
}

pub fn run(request: &Request) -> Result<Report, Failure> {
    let started = Instant::now();
    let source = fs::read(&request.source).map_err(|e| Failure::io(&request.source, &e))?;
    fs::create_dir_all(&request.formats).map_err(|e| Failure::io(&request.formats, &e))?;
    let root = match request.source.parent() {
        Some(parent) if !parent.as_os_str().is_empty() => parent.to_owned(),
        _ => PathBuf::from("."),
    };

    let (bundle, opened) = TracingBundle::new(&request.bundle);
    let mut builder = ProcessingSessionBuilder::new_with_security(SecuritySettings::new(
        SecurityStance::DisableInsecures,
    ));
    builder
        .primary_input_buffer(&source)
        .tex_input_name(&format!("{JOB}.tex"))
        .filesystem_root(root)
        .format_name("latex")
        .format_cache_path(&request.formats)
        .output_format(OutputFormat::Pdf)
        .bundle(Box::new(bundle))
        .build_date(SystemTime::UNIX_EPOCH + Duration::from_secs(request.time))
        .keep_logs(true)
        .do_not_write_output_files()
        .shell_escape_disabled();

    let mut session = builder.create(&mut Messages).map_err(classify)?;
    let outcome = session.run(&mut Messages);
    let mut files = session.into_file_data();

    // The log matters most when the run failed, so it is written first
    let log = files
        .remove(&format!("{JOB}.log"))
        .map(|file| String::from_utf8_lossy(&file.data).into_owned())
        .unwrap_or_default();
    if let Some(path) = &request.log {
        write(path, log.as_bytes())?;
    }
    if let (Some(path), Ok(names)) = (&request.trace, opened.lock()) {
        let list: String = names.iter().map(|name| format!("{name}\n")).collect();
        write(path, list.as_bytes())?;
    }

    outcome.map_err(classify)?;
    let pdf = files
        .remove(&format!("{JOB}.pdf"))
        .ok_or_else(|| Failure::Latex("the document has no pages".into()))?;
    // A PDF whose text is harder to copy is still better than none
    let readable = readable::fix_text(&pdf.data).unwrap_or_else(|error| {
        note(format_args!(
            "Warning: the text of the PDF stays as it is: {error}"
        ));
        None
    });
    write(&request.output, readable.as_ref().unwrap_or(&pdf.data))?;

    Ok(Report {
        pages: count_pages(&log),
        missing_characters: log.matches("Missing character:").count(),
        millis: started.elapsed().as_millis(),
        peak_kb: peak_kb(),
    })
}

fn classify(error: tectonic_errors::Error) -> Failure {
    let full = error
        .chain()
        .filter_map(|cause| cause.downcast_ref::<io::Error>())
        .any(is_full);
    if full {
        Failure::OutOfSpace
    } else {
        Failure::Latex(format!("{error:#}"))
    }
}

/// Writes next to the target and renames, so a killed process never leaves
/// half a file under the final name.
fn write(path: &Path, data: &[u8]) -> Result<(), Failure> {
    let mut partial = path.as_os_str().to_owned();
    partial.push(".part");
    let partial = PathBuf::from(partial);
    fs::write(&partial, data)
        .and_then(|()| fs::rename(&partial, path))
        .map_err(|e| {
            // Best effort, the original error is the one worth reporting
            let _ = fs::remove_file(&partial);
            Failure::io(path, &e)
        })
}

/// Reads the page count from "Output written on main.xdv (2 pages, ...".
/// TeX wraps log lines at 79 characters, so line breaks are ignored.
fn count_pages(log: &str) -> usize {
    let flat = log.replace(['\n', '\r'], "");
    flat.rsplit_once("Output written on ")
        .and_then(|(_, rest)| rest.split_once('('))
        .and_then(|(_, rest)| rest.split_once(" page"))
        .and_then(|(count, _)| count.trim().parse().ok())
        .unwrap_or(0)
}

/// Highest memory use of this program. `getrusage` is no help here: its value
/// starts with the size of the app that started the program.
fn peak_kb() -> u64 {
    fs::read_to_string("/proc/self/status")
        .ok()
        .and_then(|status| parse_peak_kb(&status))
        .unwrap_or(0)
}

/// Reads a line like "VmHWM:\t  182712 kB"
fn parse_peak_kb(status: &str) -> Option<u64> {
    let line = status.lines().find_map(|l| l.strip_prefix("VmHWM:"))?;
    line.split_whitespace().next()?.parse().ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_pages_across_wrapped_lines() {
        let log = "x\nOutput written on main.xdv (12 pag\nes, 3456 bytes).\n";
        assert_eq!(count_pages(log), 12);
        assert_eq!(
            count_pages("Output written on main.xdv (1 page, 3 bytes)."),
            1
        );
        assert_eq!(count_pages("No pages of output."), 0);
    }

    #[test]
    fn reads_the_peak_memory() {
        assert_eq!(
            parse_peak_kb("Name:\tx\nVmHWM:\t  182712 kB\n"),
            Some(182_712)
        );
        assert_eq!(parse_peak_kb("Name:\tx\n"), None);
        assert!(peak_kb() > 0);
    }

    #[test]
    fn failed_write_keeps_the_old_file() {
        let dir = std::env::temp_dir().join(format!("cvset-tex-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        let target = dir.join("a.pdf");
        write(&target, b"old").unwrap();
        // A folder in the place of the partial file makes the write fail
        fs::create_dir_all(dir.join("a.pdf.part")).unwrap();
        assert!(matches!(write(&target, b"new"), Err(Failure::Io(_))));
        assert_eq!(fs::read(&target).unwrap(), b"old");
        fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn full_disk_has_its_own_code() {
        let error = io::Error::from(io::ErrorKind::StorageFull);
        assert_eq!(Failure::io(Path::new("x"), &error).exit_code(), 11);
    }
}
