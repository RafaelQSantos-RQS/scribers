//! Parsing and validation of PDF export options coming from the HTTP query.

use std::num::NonZeroUsize;

use chrono::{Datelike, Timelike, Utc};
use serde::Serialize;
use typst::foundations::{Datetime, Smart};
use typst::layout::{PageRange, PageRanges};
use typst_pdf::{PdfOptions, PdfStandard, PdfStandards, Timestamp};

use crate::error::ApiError;

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
enum PdfStandardChoice {
    #[default]
    Default,
    V14,
    V15,
    V16,
    V17,
    V20,
    A1a,
    A1b,
    A2a,
    A2b,
    A2u,
    A3a,
    A3b,
    A3u,
    A4,
    A4f,
    A4e,
}

impl PdfStandardChoice {
    fn parse(raw: &str) -> Result<Self, ApiError> {
        let choice = match raw {
            "default" => Self::Default,
            "1.4" => Self::V14,
            "1.5" => Self::V15,
            "1.6" => Self::V16,
            "1.7" => Self::V17,
            "2.0" => Self::V20,
            "a-1a" => Self::A1a,
            "a-1b" => Self::A1b,
            "a-2a" => Self::A2a,
            "a-2b" => Self::A2b,
            "a-2u" => Self::A2u,
            "a-3a" => Self::A3a,
            "a-3b" => Self::A3b,
            "a-3u" => Self::A3u,
            "a-4" => Self::A4,
            "a-4f" => Self::A4f,
            "a-4e" => Self::A4e,
            _ => return Err(ApiError::bad_request("invalid PDF standard")),
        };
        Ok(choice)
    }

    fn typst(self) -> Option<PdfStandard> {
        Some(match self {
            Self::Default => return None,
            Self::V14 => PdfStandard::V_1_4,
            Self::V15 => PdfStandard::V_1_5,
            Self::V16 => PdfStandard::V_1_6,
            Self::V17 => PdfStandard::V_1_7,
            Self::V20 => PdfStandard::V_2_0,
            Self::A1a => PdfStandard::A_1a,
            Self::A1b => PdfStandard::A_1b,
            Self::A2a => PdfStandard::A_2a,
            Self::A2b => PdfStandard::A_2b,
            Self::A2u => PdfStandard::A_2u,
            Self::A3a => PdfStandard::A_3a,
            Self::A3b => PdfStandard::A_3b,
            Self::A3u => PdfStandard::A_3u,
            Self::A4 => PdfStandard::A_4,
            Self::A4f => PdfStandard::A_4f,
            Self::A4e => PdfStandard::A_4e,
        })
    }
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub(crate) struct PdfStandardDto {
    pub(crate) value: &'static str,
    pub(crate) label: &'static str,
    /// True when the standard has no PDF version range in common with PDF/UA-1.
    #[serde(rename = "unavailableWithUa1")]
    pub(crate) unavailable_with_ua1: bool,
}

/// Source of truth for the export dialog. `ua-1` is a separate toggle, not a list entry.
pub(crate) const PDF_STANDARDS: &[PdfStandardDto] = &[
    PdfStandardDto {
        value: "default",
        label: "Default (PDF 1.7)",
        unavailable_with_ua1: false,
    },
    PdfStandardDto {
        value: "1.4",
        label: "PDF 1.4",
        unavailable_with_ua1: false,
    },
    PdfStandardDto {
        value: "1.5",
        label: "PDF 1.5",
        unavailable_with_ua1: false,
    },
    PdfStandardDto {
        value: "1.6",
        label: "PDF 1.6",
        unavailable_with_ua1: false,
    },
    PdfStandardDto {
        value: "1.7",
        label: "PDF 1.7",
        unavailable_with_ua1: false,
    },
    PdfStandardDto {
        value: "2.0",
        label: "PDF 2.0",
        unavailable_with_ua1: true,
    },
    PdfStandardDto {
        value: "a-1a",
        label: "PDF/A-1a (archival)",
        unavailable_with_ua1: false,
    },
    PdfStandardDto {
        value: "a-1b",
        label: "PDF/A-1b (archival)",
        unavailable_with_ua1: false,
    },
    PdfStandardDto {
        value: "a-2a",
        label: "PDF/A-2a (archival)",
        unavailable_with_ua1: false,
    },
    PdfStandardDto {
        value: "a-2b",
        label: "PDF/A-2b (archival)",
        unavailable_with_ua1: false,
    },
    PdfStandardDto {
        value: "a-2u",
        label: "PDF/A-2u (archival)",
        unavailable_with_ua1: false,
    },
    PdfStandardDto {
        value: "a-3a",
        label: "PDF/A-3a (archival)",
        unavailable_with_ua1: false,
    },
    PdfStandardDto {
        value: "a-3b",
        label: "PDF/A-3b (archival)",
        unavailable_with_ua1: false,
    },
    PdfStandardDto {
        value: "a-3u",
        label: "PDF/A-3u (archival)",
        unavailable_with_ua1: false,
    },
    PdfStandardDto {
        value: "a-4",
        label: "PDF/A-4 (archival)",
        unavailable_with_ua1: true,
    },
    PdfStandardDto {
        value: "a-4f",
        label: "PDF/A-4f (archival)",
        unavailable_with_ua1: true,
    },
    PdfStandardDto {
        value: "a-4e",
        label: "PDF/A-4e (archival)",
        unavailable_with_ua1: true,
    },
];

#[derive(Debug, Clone, Default)]
pub(crate) struct PdfExportOptions {
    pages: Option<String>,
    standard: PdfStandardChoice,
    accessible: bool,
    tagged: Option<bool>,
}

impl PdfExportOptions {
    /// Builds options from flat query fields (`serde_urlencoded` cannot deserialize `flatten`).
    pub(crate) fn new(
        pages: Option<String>,
        standard: Option<String>,
        accessible: bool,
        tagged: Option<bool>,
    ) -> Result<Self, ApiError> {
        let standard = PdfStandardChoice::parse(standard.as_deref().unwrap_or("default"))?;
        Ok(Self {
            pages,
            standard,
            accessible,
            tagged,
        })
    }

    pub(crate) fn into_pdf_options(self, total_pages: usize) -> Result<PdfOptions, ApiError> {
        let mut list = Vec::new();
        if let Some(standard) = self.standard.typst() {
            list.push(standard);
        }
        if self.accessible {
            list.push(PdfStandard::Ua_1);
        }
        let standards = if list.is_empty() {
            PdfStandards::default()
        } else {
            PdfStandards::new(&list)
                .map_err(|error| ApiError::bad_request(error.message().as_str()))?
        };

        let page_ranges = self
            .pages
            .as_deref()
            .filter(|value| !value.trim().is_empty())
            .map(|value| parse_page_ranges(value, total_pages))
            .transpose()?;

        if self.accessible && page_ranges.is_some() {
            return Err(ApiError::bad_request(
                "PDF/UA-1 cannot be combined with a page range",
            ));
        }

        // Archival standards require a creation date; Typst's World has no `today()` here.
        let now = Utc::now();
        let timestamp = Timestamp::new_utc(
            Datetime::from_ymd_hms(
                now.year(),
                now.month() as u8,
                now.day() as u8,
                now.hour() as u8,
                now.minute() as u8,
                now.second() as u8,
            )
            .expect("current date is a valid Typst datetime"),
        );

        Ok(PdfOptions {
            ident: Smart::Auto,
            creator: Smart::Auto,
            timestamp: Some(timestamp),
            // Typst 0.15 cannot tag a subset of pages.
            tagged: if self.accessible {
                true
            } else {
                self.tagged.unwrap_or(page_ranges.is_none())
            },
            page_ranges,
            standards,
            pretty: false,
        })
    }
}

/// Accepts the CLI-style syntax `1-3,5,7-` (also `-3` for an open start).
fn parse_page_ranges(input: &str, total_pages: usize) -> Result<PageRanges, ApiError> {
    let invalid = || ApiError::bad_request("invalid page range");
    let mut ranges: Vec<PageRange> = Vec::new();

    for token in input.split(',') {
        let token = token.trim();
        if token.is_empty() {
            return Err(invalid());
        }
        let (start, end) = match token.split_once('-') {
            Some((start, end)) => (
                parse_bound(start, total_pages)?,
                parse_bound(end, total_pages)?,
            ),
            None => {
                let page = parse_bound(token, total_pages)?;
                (page, page)
            }
        };
        if start.is_none() && end.is_none() {
            return Err(invalid());
        }
        if let (Some(start), Some(end)) = (start, end) {
            if start > end {
                return Err(invalid());
            }
        }
        ranges.push(start..=end);
    }

    if ranges.is_empty() {
        return Err(invalid());
    }
    Ok(PageRanges::new(ranges))
}

fn parse_bound(raw: &str, total_pages: usize) -> Result<Option<NonZeroUsize>, ApiError> {
    let raw = raw.trim();
    if raw.is_empty() {
        return Ok(None);
    }
    let number: usize = raw
        .parse()
        .map_err(|_| ApiError::bad_request("invalid page range"))?;
    if number == 0 || number > total_pages {
        return Err(ApiError::bad_request("page out of range"));
    }
    Ok(NonZeroUsize::new(number))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn options(
        pages: Option<&str>,
        standard: PdfStandardChoice,
        accessible: bool,
        tagged: Option<bool>,
    ) -> PdfExportOptions {
        PdfExportOptions {
            pages: pages.map(str::to_owned),
            standard,
            accessible,
            tagged,
        }
    }

    #[test]
    fn every_served_standard_is_accepted_by_the_parser() {
        assert_eq!(PDF_STANDARDS.len(), 17);
        for entry in PDF_STANDARDS {
            PdfStandardChoice::parse(entry.value)
                .unwrap_or_else(|_| panic!("unserved standard: {}", entry.value));
        }
        assert_eq!(
            PDF_STANDARDS
                .iter()
                .filter(|entry| entry.unavailable_with_ua1)
                .count(),
            4
        );
    }

    #[test]
    fn all_pages_are_tagged_by_default() {
        let pdf = options(None, PdfStandardChoice::Default, false, None)
            .into_pdf_options(3)
            .expect("default options");
        assert!(pdf.page_ranges.is_none());
        assert!(pdf.tagged);
    }

    #[test]
    fn parses_mixed_page_ranges() {
        let pdf = options(Some("1-2,5"), PdfStandardChoice::Default, false, None)
            .into_pdf_options(5)
            .expect("valid ranges");
        let ranges = pdf.page_ranges.expect("page ranges");
        assert!(ranges.includes_page(NonZeroUsize::new(1).unwrap()));
        assert!(ranges.includes_page(NonZeroUsize::new(2).unwrap()));
        assert!(!ranges.includes_page(NonZeroUsize::new(3).unwrap()));
        assert!(ranges.includes_page(NonZeroUsize::new(5).unwrap()));
    }

    #[test]
    fn accepts_open_ranges() {
        for input in ["2-", "-3"] {
            assert!(
                options(Some(input), PdfStandardChoice::Default, false, None)
                    .into_pdf_options(5)
                    .is_ok(),
                "{input}"
            );
        }
    }

    #[test]
    fn rejects_invalid_and_out_of_range_pages() {
        for input in ["0", "3-1", "abc", "6", "-", "1,,2"] {
            assert_eq!(
                options(Some(input), PdfStandardChoice::Default, false, None)
                    .into_pdf_options(5)
                    .expect_err(input)
                    .status,
                axum::http::StatusCode::BAD_REQUEST,
                "{input}"
            );
        }
    }

    #[test]
    fn page_ranges_disable_tagging_by_default() {
        let pdf = options(Some("1"), PdfStandardChoice::Default, false, None)
            .into_pdf_options(2)
            .expect("page subset");
        assert!(!pdf.tagged, "Typst cannot tag a page range");
    }

    #[test]
    fn accessible_forces_tagged_and_rejects_conflicting_standard() {
        let pdf = options(None, PdfStandardChoice::Default, true, Some(false))
            .into_pdf_options(2)
            .expect("UA-1 options");
        assert!(pdf.tagged, "UA-1 must force tagged PDF");

        let error = options(None, PdfStandardChoice::V20, true, None)
            .into_pdf_options(2)
            .expect_err("incompatible standards");
        assert_eq!(error.status, axum::http::StatusCode::BAD_REQUEST);

        let error = options(Some("1"), PdfStandardChoice::Default, true, None)
            .into_pdf_options(3)
            .expect_err("UA-1 with page range");
        assert_eq!(error.status, axum::http::StatusCode::BAD_REQUEST);
    }
}
