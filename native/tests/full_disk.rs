// SPDX-License-Identifier: GPL-3.0-or-later
//! The app sends all messages to a file, which cannot grow on a full device.

use std::{
    fs::OpenOptions,
    process::{Command, Stdio},
};

fn full() -> Stdio {
    let file = OpenOptions::new().write(true).open("/dev/full").unwrap();
    Stdio::from(file)
}

#[test]
fn keeps_the_exit_code_when_messages_cannot_be_written() {
    let paths = ["--source", "--bundle", "--formats", "--output"];
    let status = Command::new(env!("CARGO_BIN_EXE_cvset-tex"))
        .args(paths.iter().flat_map(|name| [*name, "/nowhere/x"]))
        .stdout(full())
        .stderr(full())
        .status()
        .unwrap();
    assert_eq!(status.code(), Some(12));
}
