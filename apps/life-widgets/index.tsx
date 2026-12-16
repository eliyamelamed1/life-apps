// Opens from the widget's "＋ Add a task…" (keyboard up), or by itself for setup.
import { Navigation, NavigationStack, Script, Widget, VStack, HStack, Text, TextField, SecureField, Button, Spacer, List, Section, useState } from "scripting"
import { installImages, needsImages, refreshImages } from "./styler_install"
import { parseTask, createTask, dayLabel, TOPICS, Task, token, testToken, loadTasks, clearCache, gcalUrl, clearIcs, testIcs, loadEvents, todayKey } from "./lib"

function AddTask() {
  const dismiss = Navigation.useDismiss()
  const [text, setText] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("")
  const p = parseTask(text, Script.queryParameters?.day || undefined)
  const save = async () => {
    if (!p.name || busy) return
    setBusy(true); setErr("")
    try {
      const res: any = await createTask(p.name, p.due, p.topic)
      const cached = Storage.get<Task[]>("tasks") ?? []
      Storage.set("tasks", [...cached, { id: res.id, n: p.name, due: p.due, tm: null, tp: p.topic, myDay: false }])
      Widget.reloadAll(); dismiss()
    } catch (e: any) { setErr(String(e?.message ?? e)); setBusy(false) }
  }
  return <NavigationStack>
    <VStack alignment="leading" spacing={10} padding navigationTitle="New task" navigationBarTitleDisplayMode="inline"
      toolbar={{ cancellationAction: <Button title="Cancel" action={dismiss} />, confirmationAction: <Button title={busy ? "Adding…" : "Add"} action={save} disabled={!p.name || busy} /> }}>
      <TextField title="Task" value={text} onChanged={setText} prompt="Add a task…  (מחר / tomorrow / #job)" autofocus onSubmit={save} />
      {text ? <Text font="caption" foregroundStyle="secondaryLabel">{dayLabel(p.due)} · {TOPICS[p.topic] ?? "•"} {p.topic}</Text> : null}
      {err ? <Text font="caption" foregroundStyle="systemRed">{err}</Text> : null}
      <Spacer />
    </VStack>
  </NavigationStack>
}

function Setup() {
  const dismiss = Navigation.useDismiss()
  const [tok, setTok] = useState(token() ?? ""), [msg, setMsg] = useState(token() ? "Token saved ✓" : "")
  const [ics, setIcs] = useState(""), [gmsg, setGmsg] = useState(gcalUrl() ? "Google address saved ✓" : "")
  const [skey, setSkey] = useState(""), [smsg, setSmsg] = useState("")
  const saveIcs = async () => {
    const u = ics.trim(); if (!/^https:\/\/calendar\.google\.com\/calendar\/ical\//.test(u)) { setGmsg("Paste the \"Secret address in iCal format\" (starts with https://calendar.google.com/calendar/ical/)"); return }
    setGmsg("Checking…"); const r = await testIcs(u)
    if (r === "ok") { Keychain.set("gcal_ics", u); clearCache(); const evs = await loadEvents(todayKey(), 30); Widget.reloadAll(); setGmsg(`Connected to Google ✓ ${evs.filter(e => !e.hol).length} events in the next 30 days`) } else setGmsg(r)
  }
  const saveTok = async () => {
    setMsg("Checking…"); const r = await testToken(tok.trim())
    if (r === "ok") { Keychain.set("notion_token", tok.trim()); clearCache(); Widget.reloadAll(); setMsg("Connected to Notion ✓") } else setMsg(r)
  }
  const prev = (family: any, param: string) => Widget.preview({ family, parameters: { options: { Home: "home", Tasks: "tasks", Calendar: "calendar", Styler: "styler" }, default: param } })
  return <NavigationStack>
    <List navigationTitle="Life Widgets" toolbar={{ cancellationAction: <Button title="Close" action={dismiss} /> }}>
      <Section header={<Text>1 · Notion</Text>} footer={<Text>Paste an internal integration token. In Notion, share the Tasks database with that integration.</Text>}>
        <SecureField title="Token" value={tok} onChanged={setTok} prompt="ntn_…" />
        <Button title="Save and test" action={saveTok} />
        <Button title="Check tasks load" action={async () => { setMsg("Loading…"); const r = await loadTasks(true); setMsg(r.err ? "✗ " + r.err : `✓ ${r.tasks.length} tasks loaded` + (r.tasks[0] ? ` (first: ${r.tasks[0].n}, ${r.tasks[0].due ?? "no date"})` : "")); Widget.reloadAll() }} />
        {msg ? <Text font="caption">{msg}</Text> : null}
      </Section>
      <Section header={<Text>2 · Google Calendar (direct)</Text>} footer={<Text>Google Calendar on a computer → ⚙ Settings → your calendar → Integrate calendar → copy "Secret address in iCal format". It stays only on this phone. Events also come from Notion (Type = Event), so they show even before Google or the iPhone syncs.</Text>}>
        <SecureField title="Address" value={ics} onChanged={setIcs} prompt="https://calendar.google.com/calendar/ical/…" />
        <Button title="Save and test" action={saveIcs} />
        {gcalUrl() ? <Button title="Remove Google address" role="destructive" action={() => { clearIcs(); setIcs(""); Widget.reloadAll(); setGmsg("Google address removed") }} /> : null}
        {gmsg ? <Text font="caption">{gmsg}</Text> : null}
      </Section>
      <Section header={<Text>3 · iPhone Calendar</Text>} footer={<Text>Holidays and repeating events come from your iPhone Calendar, e.g. "Jewish Holidays" or "Israel Holidays".</Text>}>
        <Button title="Allow calendar access" action={async () => { try { await CalendarEvent.getAll(new Date(), new Date(Date.now() + 864e5)); setMsg("Calendar access ✓") } catch (e: any) { setMsg(String(e)) } }} />
      </Section>
      <Section header={<Text>5 · Styler</Text>} footer={<Text>Paste the Styler key once. It unpacks your clothes photos on this phone only (the public code holds them encrypted). Then add a large widget with Parameter "styler".</Text>}>
        <SecureField title="Key" value={skey} onChanged={setSkey} prompt={needsImages() ? "64 letters and digits" : "installed ✓"} />
        <Button title="Add my clothes" action={async () => { setSmsg("Unpacking…"); const r = await installImages(skey); if (r === "ok") { setSkey(""); Widget.reloadAll(); setSmsg("Styler ready ✓ Add a large widget, Parameter styler") } else setSmsg("✗ " + r) }} />
        {smsg ? <Text font="caption">{smsg}</Text> : null}
      </Section>
      <Section header={<Text>4 · Preview</Text>}>
        <Button title="Home · large" action={() => prev("systemLarge", "Home")} />
        <Button title="Tasks · medium" action={() => prev("systemMedium", "Tasks")} />
        <Button title="Tasks · large" action={() => prev("systemLarge", "Tasks")} />
        <Button title="Calendar · large" action={() => prev("systemLarge", "Calendar")} />
        <Button title="Styler · large" action={() => prev("systemLarge", "Styler")} />
      </Section>
    </List>
  </NavigationStack>
}

async function run() {
  const sk = Script.queryParameters?.stylerKey   // the key link: scripting://run/LifeWidgets?stylerKey=…
  if (sk) { const r = await installImages(sk); Widget.reloadAll(); await Dialog.alert({ message: r === "ok" ? "Styler ready ✓ Add a large widget, Parameter styler" : "✗ " + r }); Script.exit(); return }
  await refreshImages()                              // a script update brought new photos: unpack them with the saved key
  const add = Script.queryParameters?.add
  await Navigation.present({ element: add ? <AddTask /> : <Setup /> })
  Script.exit()
}
run()
