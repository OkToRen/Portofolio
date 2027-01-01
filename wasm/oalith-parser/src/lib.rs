//! A thin door into Oalith's own parser: text in, JSON out. No logic here.
//!
//! The page writes UTF-8 into a buffer from `alloc`, calls `parse`, and reads
//! back a length-prefixed JSON string. Both buffers are released by `free`.

use chrono::{DateTime, FixedOffset};
use oalith_core::{DateOrder, FixedTz, parse as parse_task};

#[unsafe(no_mangle)]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    Box::into_raw(vec![0u8; len].into_boxed_slice()) as *mut u8
}

/// # Safety
/// `ptr` and `len` must describe a buffer from `alloc` or `parse`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn free(ptr: *mut u8, len: usize) {
    drop(unsafe { Box::from_raw(std::ptr::slice_from_raw_parts_mut(ptr, len)) });
}

/// # Safety
/// `ptr` and `len` must describe a buffer from `alloc`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn parse(ptr: *const u8, len: usize, now_ms: f64, offset_minutes: i32) -> *mut u8 {
    let text = String::from_utf8_lossy(unsafe { std::slice::from_raw_parts(ptr, len) });
    let now = DateTime::from_timestamp_millis(now_ms as i64).unwrap_or_default();
    let offset = FixedOffset::east_opt(offset_minutes * 60).unwrap_or(FixedOffset::east_opt(0).unwrap());
    let parsed = parse_task(&text, now, &FixedTz(offset), DateOrder::DayMonth);
    let json = serde_json::to_vec(&parsed).unwrap_or_default();
    let mut out = Vec::with_capacity(json.len() + 4);
    out.extend_from_slice(&(json.len() as u32).to_le_bytes());
    out.extend_from_slice(&json);
    Box::into_raw(out.into_boxed_slice()) as *mut u8
}
