// SPDX-License-Identifier: GPL-3.0-or-later
//! Command line of `cvset-tex`.

use std::path::PathBuf;

pub const HELP: &str = "\
Usage: cvset-tex --source FILE --bundle DIR --formats DIR --output PDF [options]

  --source FILE    LaTeX document. Relative paths in it start at its folder
  --bundle DIR     flat folder with the TeX files and a SHA256SUM file
  --formats DIR    cache for the precomputed LaTeX format
  --output PDF     written only when the whole run succeeded
  --log FILE       where to put the TeX log
  --trace FILE     list every bundle file that was opened
  --time SECONDS   Unix time used for \\today and the PDF dates (default 0)";

#[derive(Debug, Default, PartialEq, Eq)]
pub struct Request {
    pub source: PathBuf,
    pub bundle: PathBuf,
    pub formats: PathBuf,
    pub output: PathBuf,
    pub log: Option<PathBuf>,
    pub trace: Option<PathBuf>,
    pub time: u64,
}

pub fn parse(mut args: impl Iterator<Item = String>) -> Result<Request, String> {
    let mut request = Request::default();

    while let Some(name) = args.next() {
        let value = args.next().ok_or_else(|| format!("{name} needs a value"))?;
        match name.as_str() {
            "--source" => request.source = value.into(),
            "--bundle" => request.bundle = value.into(),
            "--formats" => request.formats = value.into(),
            "--output" => request.output = value.into(),
            "--log" => request.log = Some(value.into()),
            "--trace" => request.trace = Some(value.into()),
            "--time" => {
                request.time = value
                    .parse()
                    .map_err(|_| format!("--time is not a number: {value}"))?;
            }
            _ => return Err(format!("unknown option {name}")),
        }
    }

    for (name, path) in [
        ("--source", &request.source),
        ("--bundle", &request.bundle),
        ("--formats", &request.formats),
        ("--output", &request.output),
    ] {
        if path.as_os_str().is_empty() {
            return Err(format!("{name} is missing"));
        }
    }
    Ok(request)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parse_line(line: &str) -> Result<Request, String> {
        parse(line.split_whitespace().map(String::from))
    }

    #[test]
    fn reads_all_options() {
        let request = parse_line(
            "--source a.tex --bundle b --formats f --output o.pdf --log l --trace t --time 7",
        )
        .unwrap();
        assert_eq!(request.source, PathBuf::from("a.tex"));
        assert_eq!(request.log, Some(PathBuf::from("l")));
        assert_eq!(request.time, 7);
    }

    #[test]
    fn rejects_bad_command_lines() {
        for (line, message) in [
            ("--source", "--source needs a value"),
            ("--nope x", "unknown option --nope"),
            ("--time x", "--time is not a number: x"),
            ("--source a.tex", "--bundle is missing"),
        ] {
            assert_eq!(parse_line(line).unwrap_err(), message);
        }
    }
}
