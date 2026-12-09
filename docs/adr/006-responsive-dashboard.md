# Context

Operators will use phones and narrow laptops. A shrunken desktop table is not usable.

# Decision

- Sidebar becomes a drawer under 768px.
- Endpoint table is replaced by stacked cards.
- Inspector becomes a full-screen drawer.
- Touch targets stay at least 44px.
- Cards and filters collapse to one column.

# Alternatives

- Horizontal scroll on the table
- Separate mobile app
- Hiding advanced filters on small screens

# Consequences

CSS is more explicit (two endpoint presentations). Keyboard and screen-reader labels remain on both layouts. Breakpoints cover 360px through 1440px+.
