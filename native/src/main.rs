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
mod readable;

use std::process::ExitCode;

use compile::Failure;

const USAGE: u8 = 2;

fn main() -> ExitCode {
    let request = match args::parse(std::env::args().skip(1)) {
        Ok(request) => request,
        Err(message) => {
            eprintln!("{message}\n\n{}", args::HELP);
            return ExitCode::from(USAGE);
        }
    };

    match compile::run(&request) {
        Ok(report) => {
            println!(
                "result pages={} missing={} millis={} peak_kb={}",
                report.pages, report.missing_characters, report.millis, report.peak_kb
            );
            ExitCode::SUCCESS
        }
        Err(failure) => {
            eprintln!("{failure}");
            ExitCode::from(Failure::exit_code(&failure))
        }
    }
}
