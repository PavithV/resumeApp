// SPDX-License-Identifier: GPL-3.0-or-later
//! A folder of TeX files that can write down which of them were used.

use std::{
    collections::BTreeSet,
    path::{Path, PathBuf},
    sync::{Arc, Mutex},
};

use tectonic_bundles::{dir::DirBundle, Bundle};
use tectonic_errors::Result;
use tectonic_io_base::{digest::DigestData, InputHandle, IoProvider, OpenResult};
use tectonic_status_base::StatusBackend;

pub type OpenedFiles = Arc<Mutex<BTreeSet<String>>>;

pub struct TracingBundle {
    inner: DirBundle,
    opened: OpenedFiles,
}

impl TracingBundle {
    pub fn new(dir: &Path) -> (Self, OpenedFiles) {
        let opened = OpenedFiles::default();
        let bundle = TracingBundle {
            inner: DirBundle::new(dir),
            opened: Arc::clone(&opened),
        };
        (bundle, opened)
    }

    fn note<T>(&self, name: &str, result: &OpenResult<T>) {
        if matches!(result, OpenResult::Ok(_)) {
            if let Ok(mut opened) = self.opened.lock() {
                opened.insert(name.to_owned());
            }
        }
    }
}

impl IoProvider for TracingBundle {
    fn input_open_name(
        &mut self,
        name: &str,
        status: &mut dyn StatusBackend,
    ) -> OpenResult<InputHandle> {
        let result = self.inner.input_open_name(name, status);
        self.note(name, &result);
        result
    }

    fn input_open_name_with_abspath(
        &mut self,
        name: &str,
        status: &mut dyn StatusBackend,
    ) -> OpenResult<(InputHandle, Option<PathBuf>)> {
        let result = self.inner.input_open_name_with_abspath(name, status);
        self.note(name, &result);
        result
    }
}

impl Bundle for TracingBundle {
    fn get_digest(&mut self) -> Result<DigestData> {
        self.inner.get_digest()
    }

    fn all_files(&self) -> Vec<String> {
        self.inner.all_files()
    }
}
