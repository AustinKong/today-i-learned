# TIL

Personal notes and small explanations for algorithms, data structures, and related technical topics.

Notes live in `notes/`, with one `index.md` or `index.mdx` file per note. Each note provides its title and category as YAML frontmatter. Add `draft: true` to show a note only in the local development site; `draft` defaults to `false`. Excalidraw diagrams are committed as editable `.excalidraw` sources and referenced directly from Markdown. The website build renders temporary SVG assets for publication.

Use MDX when a note needs an interactive component. Keep note-specific components in a `components/` subdirectory beside `index.mdx` and import them with relative paths, such as `./components/ClockSimulation`. Shared website components can be imported with the `@components/` alias. Add `client:visible` to hydrate a React component when it enters the viewport. MDX notes use the same URLs, wikilinks, math, and diagrams as Markdown notes.

See [STYLE_GUIDE.md](./STYLE_GUIDE.md) for the note-writing conventions.

## Commands

```sh
npm run lint:md
```

Checks Markdown files under `notes/`.

```sh
npm run lint:md:fix
```

Fixes Markdown formatting where possible.

```sh
npm run test:clock
```

Checks the CLOCK simulation's replacement logic.

## Git Hook

The repository uses `.githooks/pre-commit`. Enable it with:

```sh
git config core.hooksPath .githooks
```

The hook runs Markdown lint fixes.

## Future Improvements

Add serialization/cleanup for `.excalidraw` files using Excalidraw's official [`serializeAsJSON`](https://docs.excalidraw.com/docs/@excalidraw/excalidraw/api/utils#serializeasjson) utility. This should remove app state and deleted components to keep Git diffs stable and minimize file size.

I realize that never using corner rounded rectangles is always cleaner and more readable (i.e. using sharp corner rectangles,) check through old notes to convert corner rounded rectangles into sharp corner rectangles for readability.
