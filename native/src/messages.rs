// SPDX-License-Identifier: GPL-3.0-or-later
//! What the program writes for the app. `println!` and `eprintln!` end the
//! program when the device is full, so clippy forbids them.

use std::{fmt, io, io::Write};

/// Messages are only for the error details, a run goes on without them.
pub fn note(message: fmt::Arguments<'_>) {
    let _ = writeln!(io::stderr(), "{message}");
}

/// The app cannot do without the result, so the caller has to know.
pub fn result(line: &str, mut output: impl Write) -> io::Result<()> {
    writeln!(output, "{line}")?;
    output.flush()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reports_a_result_that_cannot_be_written() {
        let full = std::fs::OpenOptions::new()
            .write(true)
            .open("/dev/full")
            .unwrap();
        let error = result("result pages=1", full).unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::StorageFull);
    }
}
