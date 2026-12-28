// SPDX-License-Identifier: GPL-3.0-or-later
//! `cvset-tex`: turns one LaTeX file into one PDF, offline.
//!
//! The Android app starts this program as a child process for every PDF. The
//! TeX engine keeps global state, so a fresh process per document is the
//! simplest way to get clean runs, safe cancellation and crash isolation.
//!
//! The last line on stdout is `result key=value ...`. The exit code tells the
//! caller what happened, see [`Failure::exit_code`].

mod args;
mod bundle;
mod compile;
mod messages;
mod readable;

use std::{io, path::Path, process::ExitCode};

use compile::{Failure, Report};

const USAGE: u8 = 2;

fn main() -> ExitCode {
    let request = match args::parse(std::env::args().skip(1)) {
        Ok(request) => request,
        Err(message) => {
            messages::note(format_args!("{message}\n\n{}", args::HELP));
            return ExitCode::from(USAGE);
        }
    };

    match compile::run(&request).and_then(|report| finish(&report)) {
        Ok(()) => ExitCode::SUCCESS,
        Err(failure) => {
            messages::note(format_args!("{failure}"));
            ExitCode::from(failure.exit_code())
        }
    }
}

fn finish(report: &Report) -> Result<(), Failure> {
    let line = format!(
        "result pages={} missing={} millis={} peak_kb={}",
        report.pages, report.missing_characters, report.millis, report.peak_kb
    );
    messages::result(&line, io::stdout()).map_err(|e| Failure::io(Path::new("result"), &e))
}
