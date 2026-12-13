import { Plugin } from "@opencode/plugin/tui"
import { bold, fg, StyledText, TextRenderable } from "@opentui/core"
import { statusTree } from "./tree.ts"

const colours = {
  dark: { blue: "#80BBFF", red: "#FF8895", orange: "#FFAB72", green: "#74DDA5", purple: "#C7A0FF", yellow: "#FBD17D" },
  light: { blue: "#0055B9", red: "#B61B35", orange: "#AD4C0D", green: "#0E7043", purple: "#7836B4", yellow: "#875800" },
}

export default Plugin.define({
  id: "status-tree",
  setup(context) {
    return context.markdown.registerCodeBlockRenderer("status-tree", block => {
      const spans = block.closed && statusTree(block.text, Reflect.get(globalThis, "Bun")?.stringWidth)
      if (!spans) {
        return new TextRenderable(context.renderer, { content: block.text, fg: context.theme.text.base, wrapMode: "word" })
      }

      const palette = { ...colours[context.themeMode], base: context.theme.text.base, muted: context.theme.text.muted }
      const chunks = spans.map(span => {
        const chunk = fg(palette[span.tone])(span.text)
        return span.bold ? bold(chunk) : chunk
      })
      return new TextRenderable(context.renderer, { content: new StyledText(chunks), wrapMode: "word" })
    })
  },
})
