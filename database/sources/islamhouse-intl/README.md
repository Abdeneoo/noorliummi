# IslamHouse books in Turkish, Indonesian and Urdu (umrah and fiqh)

Built by `apps/web/scripts/build-intl-books.py` (which uses `extract-ih-book.py`) into `apps/web/src/data/intl-books/<lang>/<slug>.json`.
Source Word files are listed with their IslamHouse item numbers and URLs in the script; their SHA-256 values are in SHA256SUMS.
Text is verbatim. Removed only: page/TOC entries and footnotes (python-docx does not read them). Symbol-font honorifics are
written out (ﷺ etc.); verses typed in an unreadable Quran-font encoding become ﴿ … ﴾ with their reference kept.
Rights: IslamHouse written approval of 26-11-2026.
