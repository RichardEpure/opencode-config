type Tone = "base" | "muted" | "blue" | "red" | "orange" | "green" | "purple" | "yellow"
type Span = { text: string; tone: Tone; bold?: boolean }

function labelTone(label: string): Tone {
  const progress = /^\[(\d+)\/(\d+) (?:complete|approved)\]$/i.exec(label)
  if (progress) {
    if (Number(progress[1]) === 0) return "base"
    return progress[1] === progress[2] ? "yellow" : "purple"
  }
  if (/^\[complete\]$/i.test(label)) return "green"
  if (/^\[(blocked|paused|conflict|failed|checks failed|changes requested)/i.test(label)) return "red"
  if (/^\[builds on /i.test(label)) return "orange"
  if (/^\[transition/i.test(label)) return "yellow"
  if (/in progress\]$/i.test(label)) return "purple"
  if (/^\[(needs |awaiting |approved|queued for merge|ready for |merged|stack reviewed|stack queued)/i.test(label)) return "yellow"
  if (/^\[(available|standalone)\]$/i.test(label)) return "base"
  return "muted"
}

function parseRow(line: string) {
  const match = /^([ │├└─]*)(#\d+|L-\d+|P\d+) +(\S.*?) +(<[^<>]+>)((?: +\[[^\]]+\])*) *(←)?$/.exec(line.trimEnd())
  if (!match) return
  const [, prefix, id, title, role, tail, selected] = match
  const labels = tail.match(/\[[^\]]+\]/g) ?? []
  const blockers = labels.flatMap(label =>
    /^\[blocked by /i.test(label) ? label.match(/#\d+|L-\d+|P\d+/g) ?? [] : [],
  )
  return { prefix, id, title, role, labels, blockers, selected }
}

type Row = NonNullable<ReturnType<typeof parseRow>>

// Walk dependency edges, not tree indentation. Breadth first keeps direct blockers red
// even when the same issue also appears further down another dependency path.
function focusColours(rows: Map<string, Row>, selected: string) {
  const colours = new Map<string, Tone>([[selected, "blue"]])
  for (const id of colours.keys()) {
    for (const blocker of rows.get(id)?.blockers ?? []) {
      if (!colours.has(blocker)) colours.set(blocker, id === selected ? "red" : "orange")
    }
  }
  return colours
}

/** Return undefined for an incomplete or ambiguous tree so the host can show the source. */
export function statusTree(text: string, width: (s: string) => number = s => s.length) {
  const rows = new Map<string, Row>()
  let selected: string | undefined
  let titleWidth = 0
  let roleWidth = 0
  for (const line of text.trimEnd().split(/\r?\n/)) {
    const row = parseRow(line)
    if (!row || rows.has(row.id) || (selected && row.selected)) return
    if (row.selected) selected = row.id
    rows.set(row.id, row)
    titleWidth = Math.max(titleWidth, width(`${row.prefix}${row.id} ${row.title}`))
    roleWidth = Math.max(roleWidth, width(row.role))
  }

  const colours = selected ? focusColours(rows, selected) : new Map<string, Tone>()
  const spans: Span[] = []
  for (const { prefix, id, title, role, labels } of rows.values()) {
    const name = `${id} ${title}`
    // A single long issue should wrap on its own instead of pushing every label off screen.
    const padding = " ".repeat(1 + Math.min(32, titleWidth - width(prefix + name)))
    spans.push({ text: (spans.length ? "\n" : "") + prefix, tone: "muted" })
    spans.push({ text: name, tone: colours.get(id) ?? "base", bold: colours.has(id) })
    spans.push({ text: padding + role, tone: "muted" })
    for (const [i, label] of labels.entries()) {
      const gap = i === 0 ? " ".repeat(1 + Math.min(16, roleWidth - width(role))) : " "
      spans.push({ text: gap + label, tone: labelTone(label) })
    }
  }
  return spans
}
