// SPDX-License-Identifier: GPL-3.0-or-later
//! Makes the text of a PDF readable for copy and paste and for application
//! software.
//!
//! A PDF stores glyph numbers and a "ToUnicode" table that turns them back
//! into text. Tectonic builds that table from the font. When a glyph stands for
//! several characters, it takes the last one, so a font that draws "-" and
//! U+2011 the same way turns every "-" into U+2011. Ligatures such as "ff" can
//! end up as a single character that hardly any search finds.

use std::fmt::Write;

use lopdf::{Document, Object, ObjectId};

/// What people type instead of a character that only looks the same
fn typed(unit: u16) -> Option<&'static str> {
    Some(match unit {
        0x00A0 => " ",
        0x03BC => "\u{B5}",
        0x2010 | 0x2011 => "-",
        0xFB00 => "ff",
        0xFB01 => "fi",
        0xFB02 => "fl",
        0xFB03 => "ffi",
        0xFB04 => "ffl",
        _ => return None,
    })
}

/// Returns the corrected PDF, or `None` when there is nothing to correct.
pub fn fix_text(pdf: &[u8]) -> lopdf::Result<Option<Vec<u8>>> {
    let mut document = Document::load_mem(pdf)?;
    let tables: Vec<ObjectId> = document
        .objects
        .values()
        .filter_map(|object| object.as_dict().ok()?.get(b"ToUnicode").ok())
        .filter_map(|table| table.as_reference().ok())
        .collect();

    let mut changed = false;
    for id in tables {
        let Object::Stream(stream) = document.get_object_mut(id)? else {
            continue;
        };
        let table = stream.decompressed_content()?;
        if let Some(fixed) = fix_table(&String::from_utf8_lossy(&table)) {
            stream.set_plain_content(fixed.into_bytes());
            stream.compress()?;
            changed = true;
        }
    }
    if !changed {
        return Ok(None);
    }
    let mut fixed = Vec::new();
    document.save_modern(&mut fixed)?;
    Ok(Some(fixed))
}

/// Works line by line, because Tectonic writes one entry per line:
/// `<glyph> <text>` or `<first glyph> <last glyph> <text of the first>`.
fn fix_table(table: &str) -> Option<String> {
    let mut fixed = String::with_capacity(table.len());
    let mut changed = false;
    for line in table.lines() {
        match fix_entry(line) {
            Some(entry) => {
                fixed.push_str(&entry);
                changed = true;
            }
            None => fixed.push_str(line),
        }
        fixed.push('\n');
    }
    changed.then_some(fixed)
}

fn fix_entry(line: &str) -> Option<String> {
    let fields: Option<Vec<Vec<u16>>> = line.split_whitespace().map(units).collect();
    match fields?.as_slice() {
        [glyph, text] if text.iter().any(|unit| typed(*unit).is_some()) => {
            Some(format!("{} {}", hex(glyph), hex(&typed_units(text))))
        }
        [first, last, start] => {
            let (&[from], &[to], &[start]) = (first.as_slice(), last.as_slice(), start.as_slice())
            else {
                return None;
            };
            let texts = start..=start.checked_add(to.checked_sub(from)?)?;
            if !texts.clone().any(|unit| typed(unit).is_some()) {
                return None;
            }
            // A range can only count upwards, a list can hold any text
            let list: Vec<String> = texts.map(|unit| hex(&typed_units(&[unit]))).collect();
            Some(format!("{} {} [{}]", hex(first), hex(last), list.join(" ")))
        }
        _ => None,
    }
}

fn typed_units(text: &[u16]) -> Vec<u16> {
    let mut result = Vec::new();
    for &unit in text {
        match typed(unit) {
            Some(replacement) => result.extend(replacement.encode_utf16()),
            None => result.push(unit),
        }
    }
    result
}

/// Reads UTF-16 such as `<00660066>`
fn units(field: &str) -> Option<Vec<u16>> {
    let digits = field.strip_prefix('<')?.strip_suffix('>')?;
    if digits.is_empty() || digits.len() % 4 != 0 || !digits.is_ascii() {
        return None;
    }
    (0..digits.len())
        .step_by(4)
        .map(|start| u16::from_str_radix(&digits[start..start + 4], 16).ok())
        .collect()
}

fn hex(units: &[u16]) -> String {
    let mut result = String::from("<");
    for unit in units {
        // Writing to a string cannot fail
        let _ = write!(result, "{unit:04X}");
    }
    result.push('>');
    result
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn replaces_lookalikes_of_single_glyphs() {
        let table = "2 beginbfchar\n<01F6> <2011>\n<0035> <007A>\nendbfchar\n";
        assert_eq!(
            fix_table(table).unwrap(),
            "2 beginbfchar\n<01F6> <002D>\n<0035> <007A>\nendbfchar\n"
        );
    }

    #[test]
    fn splits_ligatures() {
        assert_eq!(fix_entry("<0001> <FB03>").unwrap(), "<0001> <006600660069>");
        assert_eq!(
            fix_entry("<0001> <FB000069>").unwrap(),
            "<0001> <006600660069>"
        );
    }

    #[test]
    fn turns_a_range_into_a_list_when_needed() {
        assert_eq!(
            fix_entry("<0010> <0012> <2010>").unwrap(),
            "<0010> <0012> [<002D> <002D> <2012>]"
        );
        assert_eq!(fix_entry("<0010> <0012> <0041>"), None);
    }

    #[test]
    fn leaves_everything_else_alone() {
        let table = "<0000> <FFFF>\n9 beginbfchar\n<0011> <D83DDE00>\nendbfchar\n";
        assert_eq!(fix_table(table), None);
        assert_eq!(fix_entry("  /Registry (Adobe)"), None);
        assert_eq!(fix_entry(""), None);
    }

    #[test]
    fn rejects_what_is_not_a_pdf() {
        assert!(fix_text(b"no PDF").is_err());
    }
}
