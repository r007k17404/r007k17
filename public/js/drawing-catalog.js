/**
 * Complete 94-tool drawing catalog across 8 categories
 * matching the original R007K17 Trading Terminal specification.
 */

export const DRAWING_CATEGORIES = Object.freeze([
  { id: 'cursors', label: 'Cursors', short: 'Cur' },
  { id: 'trend', label: 'Trend Line Tools', short: 'TL' },
  { id: 'fib', label: 'Gann & Fibonacci', short: 'Fib' },
  { id: 'patterns', label: 'Patterns', short: 'Pat' },
  { id: 'forecast', label: 'Forecasting & Measurement', short: 'Fcst' },
  { id: 'shapes', label: 'Geometric Shapes', short: 'Shp' },
  { id: 'annotations', label: 'Annotation Tools', short: 'Txt' },
  { id: 'icons', label: 'Icons & Markers', short: 'Icn' },
]);

export const DRAWING_TOOLS = Object.freeze([
  // Cursors (5)
  { id: 'select', name: 'Cross', category: 'cursors', mode: 'cursor', badge: '✛' },
  { id: 'dot', name: 'Dot', category: 'cursors', mode: 'cursor', badge: '•' },
  { id: 'arrow_cursor', name: 'Arrow', category: 'cursors', mode: 'cursor', badge: '↖' },
  { id: 'demo_cursor', name: 'Demonstration', category: 'cursors', mode: 'cursor', badge: '◎' },
  { id: 'eraser', name: 'Eraser', category: 'cursors', mode: 'eraser', badge: '⌫' },

  // Trend Line Tools (17)
  { id: 'trend', name: 'Trend Line', category: 'trend', mode: 'two-point', badge: '╱' },
  { id: 'ray', name: 'Ray', category: 'trend', mode: 'two-point', badge: '↗' },
  { id: 'infoline', name: 'Info Line', category: 'trend', mode: 'two-point', badge: 'i' },
  { id: 'extended', name: 'Extended Line', category: 'trend', mode: 'two-point', badge: '↔' },
  { id: 'trendangle', name: 'Trend Angle', category: 'trend', mode: 'two-point', badge: '∠' },
  { id: 'horizontal', name: 'Horizontal Line', category: 'trend', mode: 'one-point', badge: '─' },
  { id: 'hray', name: 'Horizontal Ray', category: 'trend', mode: 'one-point', badge: '→' },
  { id: 'vertical', name: 'Vertical Line', category: 'trend', mode: 'one-point', badge: '│' },
  { id: 'crossline', name: 'Cross Line', category: 'trend', mode: 'one-point', badge: '┼' },
  { id: 'channel', name: 'Parallel Channel', category: 'trend', mode: 'two-point', badge: '═' },
  { id: 'regression', name: 'Regression Trend', category: 'trend', mode: 'two-point', badge: '∿' },
  { id: 'flattop', name: 'Flat Top/Bottom', category: 'trend', mode: 'two-point', badge: '⏣' },
  { id: 'disjoint', name: 'Disjoint Channel', category: 'trend', mode: 'two-point', badge: '∥' },
  { id: 'pitchfork', name: 'Pitchfork', category: 'trend', mode: 'two-point', badge: 'Ψ' },
  { id: 'schiff', name: 'Schiff Pitchfork', category: 'trend', mode: 'two-point', badge: 'ψ' },
  { id: 'mod_schiff', name: 'Modified Schiff Pitchfork', category: 'trend', mode: 'two-point', badge: 'ψ+' },
  { id: 'insidefork', name: 'Inside Pitchfork', category: 'trend', mode: 'two-point', badge: '⑂' },

  // Gann & Fibonacci (12)
  { id: 'fib', name: 'Fib Retracement', category: 'fib', mode: 'two-point', badge: 'F' },
  { id: 'fibext', name: 'Trend-Based Fib Extension', category: 'fib', mode: 'two-point', badge: 'Fx' },
  { id: 'fibchannel', name: 'Fib Channel', category: 'fib', mode: 'two-point', badge: 'Fc' },
  { id: 'fibtime', name: 'Fib Time Zone', category: 'fib', mode: 'two-point', badge: 'Ft' },
  { id: 'fibfan', name: 'Fib Speed Resistance Fan', category: 'fib', mode: 'two-point', badge: 'Ff' },
  { id: 'fibcircles', name: 'Fib Circles', category: 'fib', mode: 'two-point', badge: '○' },
  { id: 'fibspiral', name: 'Fib Spiral', category: 'fib', mode: 'two-point', badge: '＠' },
  { id: 'fibarcs', name: 'Fib Speed Resistance Arcs', category: 'fib', mode: 'two-point', badge: '⌒' },
  { id: 'fibwedge', name: 'Fib Wedge', category: 'fib', mode: 'two-point', badge: '∠' },
  { id: 'gannbox', name: 'Gann Box', category: 'fib', mode: 'two-point', badge: '⊞' },
  { id: 'gannsquare', name: 'Gann Square Fixed', category: 'fib', mode: 'two-point', badge: '⊠' },
  { id: 'gannfan', name: 'Gann Fan', category: 'fib', mode: 'two-point', badge: '◺' },

  // Patterns (11)
  { id: 'xabcd', name: 'XABCD', category: 'patterns', mode: 'two-point', badge: 'M' },
  { id: 'cypher', name: 'Cypher', category: 'patterns', mode: 'two-point', badge: 'C' },
  { id: 'headshoulders', name: 'Head and Shoulders', category: 'patterns', mode: 'two-point', badge: 'HS' },
  { id: 'abcd', name: 'ABCD', category: 'patterns', mode: 'two-point', badge: 'AB' },
  { id: 'triangle_pat', name: 'Triangle Pattern', category: 'patterns', mode: 'two-point', badge: '△' },
  { id: 'threedrives', name: 'Three Drives', category: 'patterns', mode: 'two-point', badge: '3D' },
  { id: 'elliott', name: 'Elliott Impulse 12345', category: 'patterns', mode: 'two-point', badge: 'E5' },
  { id: 'elliott_abc', name: 'Elliott Correction ABC', category: 'patterns', mode: 'two-point', badge: 'EC' },
  { id: 'cyclic', name: 'Cyclic Lines', category: 'patterns', mode: 'two-point', badge: '‖' },
  { id: 'timecycles', name: 'Time Cycles', category: 'patterns', mode: 'two-point', badge: '⟳' },
  { id: 'sine', name: 'Sine Line', category: 'patterns', mode: 'two-point', badge: '∼' },

  // Forecasting & Measurement (13)
  { id: 'longpos', name: 'Long Position', category: 'forecast', mode: 'two-point', badge: 'L' },
  { id: 'shortpos', name: 'Short Position', category: 'forecast', mode: 'two-point', badge: 'S' },
  { id: 'forecast', name: 'Forecast', category: 'forecast', mode: 'two-point', badge: '»' },
  { id: 'barspattern', name: 'Bars Pattern', category: 'forecast', mode: 'two-point', badge: '▥' },
  { id: 'ghost', name: 'Ghost Feed', category: 'forecast', mode: 'two-point', badge: '◌' },
  { id: 'avwap', name: 'Anchored VWAP', category: 'forecast', mode: 'one-point', badge: 'VW' },
  { id: 'frvp', name: 'Fixed Range Volume Profile', category: 'forecast', mode: 'two-point', badge: 'VP' },
  { id: 'anchored_frvp', name: 'Anchored Volume Profile', category: 'forecast', mode: 'two-point', badge: 'AV' },
  { id: 'projection', name: 'Projection', category: 'forecast', mode: 'two-point', badge: '⤢' },
  { id: 'session_box', name: 'Session / Killzone Box', category: 'forecast', mode: 'two-point', badge: 'KZ' },
  { id: 'pricerange', name: 'Price Range', category: 'forecast', mode: 'two-point', badge: '↕' },
  { id: 'daterange', name: 'Date Range', category: 'forecast', mode: 'two-point', badge: '↔' },
  { id: 'datepricerange', name: 'Date & Price Range', category: 'forecast', mode: 'two-point', badge: '⤢' },

  // Geometric Shapes (16)
  { id: 'brush', name: 'Brush', category: 'shapes', mode: 'freehand', badge: '✎' },
  { id: 'highlighter', name: 'Highlighter', category: 'shapes', mode: 'freehand', badge: '🖍' },
  { id: 'arrowmarker', name: 'Arrow Marker', category: 'shapes', mode: 'two-point', badge: '➜' },
  { id: 'arrowshape', name: 'Arrow', category: 'shapes', mode: 'two-point', badge: '↗' },
  { id: 'rectangle', name: 'Rectangle', category: 'shapes', mode: 'two-point', badge: '▭' },
  { id: 'order_block', name: 'Order Block (OB)', category: 'shapes', mode: 'two-point', badge: 'OB' },
  { id: 'fvg_zone', name: 'Fair Value Gap (FVG)', category: 'shapes', mode: 'two-point', badge: 'FV' },
  { id: 'rotrect', name: 'Rotated Rectangle', category: 'shapes', mode: 'two-point', badge: '◇' },
  { id: 'path', name: 'Path', category: 'shapes', mode: 'two-point', badge: '⟋' },
  { id: 'circle', name: 'Circle', category: 'shapes', mode: 'two-point', badge: '○' },
  { id: 'ellipse', name: 'Ellipse', category: 'shapes', mode: 'two-point', badge: '⬭' },
  { id: 'polyline', name: 'Polyline', category: 'shapes', mode: 'two-point', badge: '⌃' },
  { id: 'triangle_shape', name: 'Triangle', category: 'shapes', mode: 'two-point', badge: '△' },
  { id: 'arc', name: 'Arc', category: 'shapes', mode: 'two-point', badge: '⌒' },
  { id: 'curve', name: 'Curve', category: 'shapes', mode: 'two-point', badge: '╭' },
  { id: 'doublecurve', name: 'Double Curve', category: 'shapes', mode: 'two-point', badge: '∫' },

  // Annotation Tools (10)
  { id: 'text', name: 'Text', category: 'annotations', mode: 'text', badge: 'T' },
  { id: 'anchoredtext', name: 'Anchored Text', category: 'annotations', mode: 'text', badge: 'AT' },
  { id: 'note', name: 'Note', category: 'annotations', mode: 'text', badge: 'N' },
  { id: 'pricenote', name: 'Price Note', category: 'annotations', mode: 'text', badge: 'PN' },
  { id: 'pin', name: 'Pin', category: 'annotations', mode: 'text', badge: '⌖' },
  { id: 'callout', name: 'Callout', category: 'annotations', mode: 'text', badge: '◩' },
  { id: 'comment', name: 'Comment', category: 'annotations', mode: 'text', badge: '💬' },
  { id: 'pricelabel', name: 'Price Label', category: 'annotations', mode: 'one-point', badge: '⚑' },
  { id: 'signpost', name: 'Signpost', category: 'annotations', mode: 'text', badge: '⛿' },
  { id: 'flagmark', name: 'Flag Mark', category: 'annotations', mode: 'one-point', badge: '⚑' },

  // Icons & Markers (10)
  { id: 'icon_up', name: 'Arrow Mark Up', category: 'icons', mode: 'icon', glyph: '▲', badge: '▲' },
  { id: 'icon_down', name: 'Arrow Mark Down', category: 'icons', mode: 'icon', glyph: '▼', badge: '▼' },
  { id: 'icon_star', name: 'Star', category: 'icons', mode: 'icon', glyph: '★', badge: '★' },
  { id: 'icon_heart', name: 'Heart', category: 'icons', mode: 'icon', glyph: '♥', badge: '♥' },
  { id: 'icon_flag', name: 'Flag', category: 'icons', mode: 'icon', glyph: '⚑', badge: '⚑' },
  { id: 'icon_check', name: 'Check', category: 'icons', mode: 'icon', glyph: '✔', badge: '✔' },
  { id: 'icon_warn', name: 'Warning', category: 'icons', mode: 'icon', glyph: '⚠', badge: '⚠' },
  { id: 'icon_cross', name: 'Cross Mark', category: 'icons', mode: 'icon', glyph: '✖', badge: '✖' },
  { id: 'icon_bolt', name: 'Bolt', category: 'icons', mode: 'icon', glyph: '⚡', badge: '⚡' },
  { id: 'icon_diamond', name: 'Diamond', category: 'icons', mode: 'icon', glyph: '◆', badge: '◆' },
]);

export const DRAWING_TOOL_MAP = Object.freeze(
  Object.fromEntries(DRAWING_TOOLS.map((t) => [t.id, t]))
);

export function getToolsByCategory(categoryId) {
  return DRAWING_TOOLS.filter((t) => t.category === categoryId);
}

export const GLOBAL_TIMEZONES = Object.freeze([
  { id: 'UTC', label: 'UTC (GMT+0)' },
  { id: 'Asia/Dhaka', label: 'BST · Dhaka (UTC+6)' },
  { id: 'America/New_York', label: 'New York (EST/EDT)' },
  { id: 'America/Chicago', label: 'Chicago (CST/CDT)' },
  { id: 'America/Denver', label: 'Denver (MST/MDT)' },
  { id: 'America/Los_Angeles', label: 'Los Angeles (PST/PDT)' },
  { id: 'America/Toronto', label: 'Toronto (EST/EDT)' },
  { id: 'America/Sao_Paulo', label: 'São Paulo (BRT)' },
  { id: 'America/Mexico_City', label: 'Mexico City (CST)' },
  { id: 'America/Bogota', label: 'Bogotá (COT)' },
  { id: 'America/Argentina/Buenos_Aires', label: 'Buenos Aires (ART)' },
  { id: 'Europe/London', label: 'London (GMT/BST)' },
  { id: 'Europe/Dublin', label: 'Dublin (GMT/IST)' },
  { id: 'Europe/Paris', label: 'Paris (CET/CEST)' },
  { id: 'Europe/Berlin', label: 'Frankfurt / Berlin (CET)' },
  { id: 'Europe/Zurich', label: 'Zurich (CET/CEST)' },
  { id: 'Europe/Madrid', label: 'Madrid (CET/CEST)' },
  { id: 'Europe/Rome', label: 'Rome (CET/CEST)' },
  { id: 'Europe/Amsterdam', label: 'Amsterdam (CET)' },
  { id: 'Europe/Stockholm', label: 'Stockholm (CET)' },
  { id: 'Europe/Athens', label: 'Athens (EET)' },
  { id: 'Europe/Istanbul', label: 'Istanbul (TRT UTC+3)' },
  { id: 'Europe/Moscow', label: 'Moscow (MSK UTC+3)' },
  { id: 'Africa/Cairo', label: 'Cairo (EET)' },
  { id: 'Africa/Johannesburg', label: 'Johannesburg (SAST)' },
  { id: 'Africa/Lagos', label: 'Lagos (WAT)' },
  { id: 'Asia/Dubai', label: 'Dubai (GST UTC+4)' },
  { id: 'Asia/Karachi', label: 'Karachi (PKT UTC+5)' },
  { id: 'Asia/Kolkata', label: 'Mumbai / Delhi (IST UTC+5:30)' },
  { id: 'Asia/Bangkok', label: 'Bangkok (ICT UTC+7)' },
  { id: 'Asia/Singapore', label: 'Singapore (SGT UTC+8)' },
  { id: 'Asia/Hong_Kong', label: 'Hong Kong (HKT UTC+8)' },
  { id: 'Asia/Shanghai', label: 'Shanghai (CST UTC+8)' },
  { id: 'Asia/Tokyo', label: 'Tokyo (JST UTC+9)' },
  { id: 'Australia/Sydney', label: 'Sydney (AEST/AEDT)' },
]);
