# libreshelf design brief

Use the `libreshelf` name on the wordmark, screen titles and application window. Use original book examples and cover art. The shell has no avatar, notification control or audio control.

## Library and reader

- Library layout uses a fixed 240 px sidebar and a main grid. Put **Continue Reading** first and provide one search field and one **Import** button. Show book details only when a book is selected.
- Cards show cover, title, author, a thin progress bar and one reading status. English labels are **New**, **Reading** and **Completed**. Portuguese labels are **Novo**, **Lendo** and **Concluído**. Omit format and layout chips. Generate missing covers with a deterministic title-derived color, title and author, with a foreground chosen for contrast.
- Sidebar footer shows **Offline • Local Only**, book count and managed storage usage.
- Reader opens with a collapsible left TOC and a central text column targeting 65–75 characters per line. Additional side panels start closed. Anchor typography controls to **Aa**. Show reading progress as a percentage.

## Themes, type and accessibility

- Version 1.0 has Light, Dark and Sepia. Soft Sage is deferred. Sample the muted green and supporting surfaces from the supplied source mockups. Source mockups were unavailable in this session, so color values are pending. Define semantic CSS custom properties for background, surface, text, muted text, borders, accent, accent foreground and focus. Verify every foreground/background pair in all three themes.
- Bundle EB Garamond, Literata and Atkinson Hyperlegible for reading and Inter for the interface, with redistribution notices. Keep font loading local in all views.
- Require WCAG AA contrast, visible focus, keyboard operation throughout the library and reader, and `prefers-reduced-motion` support. Verify that the Aa popover and TOC work from the keyboard and return focus on close. Test reading controls at increased font size.
