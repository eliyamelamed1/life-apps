// Opens from the widget's "＋ Add a task…" (keyboard up), or by itself for setup.
import { Navigation, NavigationStack, Script, Widget, VStack, HStack, Image, Text, TextField, SecureField, Button, Spacer, List, Section, useState } from "scripting"
import { installImages, needsImages, refreshImages } from "./styler_install"
import { apply, fetchNew, unfinished } from "./update_lib"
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

// One saved secret: a ✓ line with Change, or the box to paste it into. Nothing to paste again once it's saved.
const Saved = ({ label, onChange }: { label: string; onChange: () => void }) => <HStack><Image systemName="checkmark.circle.fill" foregroundStyle="systemGreen" /><Text>{label}</Text><Spacer /><Button title="Change" action={onChange} /></HStack>

function Setup() {
  const dismiss = Navigation.useDismiss()
  const [edit, setEdit] = useState({ notion: !token(), google: !gcalUrl(), styler: needsImages() })
  const [ver, setVer] = useState(Script.metadata?.version ?? ""), [umsg, setUmsg] = useState(() => unfinished(Script.directory) ? "The last update didn't finish. Check for updates finishes it" : ""), [up, setUp] = useState(false)
  const kept = !!token() || !!gcalUrl() || !needsImages(), [cmsg, setCmsg] = useState("")
  const update = async () => {
    if (up) return
    setUp(true); setUmsg("Checking…")
    try {
      const n = await fetchNew(Script.directory, unfinished(Script.directory) ? "0" : ver) // a half update is finished even at the same version
      if (!n) setUmsg("You have the newest version ✓")
      else {
        const r = apply({ dir: Script.directory, version: ver }, n.files)
        if (r.ok) { setVer(n.version); setUmsg(`Updated to ${n.version} ✓`); Widget.reloadAll() }
        else setUmsg(r.restored ? `✗ Not updated, still ${ver}. ${r.err}` : `✗ Stopped in the middle, tap again to finish. ${r.err}`)
      }
    } catch (e: any) { setUmsg("✗ Not updated. " + String(e?.message ?? e)) }
    setUp(false)
  }
  const [tok, setTok] = useState(""), [msg, setMsg] = useState("")
  const [ics, setIcs] = useState(""), [gmsg, setGmsg] = useState("")
  const [skey, setSkey] = useState(""), [smsg, setSmsg] = useState("")
  const saveIcs = async () => {
    const u = ics.trim(); if (!/^https:\/\/calendar\.google\.com\/calendar\/ical\//.test(u)) { setGmsg("Paste the \"Secret address in iCal format\" (starts with https://calendar.google.com/calendar/ical/)"); return }
    setGmsg("Checking…"); const r = await testIcs(u)
    if (r === "ok") { Keychain.set("gcal_ics", u); clearCache(); const evs = await loadEvents(todayKey(), 30); Widget.reloadAll(); setIcs(""); setEdit(x => ({ ...x, google: false })); setGmsg(`Connected to Google ✓ ${evs.filter(e => !e.hol).length} events in the next 30 days`) } else setGmsg(r)
  }
  const saveTok = async () => {
    setMsg("Checking…"); const r = await testToken(tok.trim())
    if (r === "ok") { Keychain.set("notion_token", tok.trim()); clearCache(); Widget.reloadAll(); setTok(""); setEdit(x => ({ ...x, notion: false })); setMsg("Connected to Notion ✓") } else setMsg(r)
  }
  const prev = (family: any, param: string) => Widget.preview({ family, parameters: { options: { Home: "home", Tasks: "tasks", Calendar: "calendar", Styler: "styler" }, default: param } })
  const about = <Section header={<Text>LifeWidgets {ver}</Text>} footer={kept ? <Text>Deleting LifeWidgets deletes what you saved.</Text> : undefined}>
    <Button title={up ? "Checking…" : "Check for updates"} action={update} disabled={up} />
    {umsg && !up ? <Text font="caption">{umsg}</Text> : null}
  </Section>
  return <NavigationStack>
    <List navigationTitle="Life Widgets" toolbar={{ cancellationAction: <Button title="Close" action={dismiss} /> }}>
      {kept ? about : null}
      <Section header={<Text>Notion</Text>} footer={!edit.notion ? undefined : <Text>Paste an internal integration token. In Notion, share the Tasks database with that integration.</Text>}>
        {!edit.notion ? <Saved label="Token saved" onChange={() => setEdit(x => ({ ...x, notion: true }))} /> : null}
        {edit.notion ? <SecureField title="Token" value={tok} onChanged={setTok} prompt="ntn_…" /> : null}
        {edit.notion ? <Button title="Save and test" action={saveTok} disabled={!tok.trim()} /> : null}
        {edit.notion && token() ? <Button title="Cancel" action={() => { setTok(""); setEdit(x => ({ ...x, notion: false })) }} /> : null}
        {token() ? <Button title="Check tasks load" action={async () => { setMsg("Loading…"); const r = await loadTasks(true); setMsg(r.err ? "✗ " + r.err : `✓ ${r.tasks.length} tasks loaded` + (r.tasks[0] ? ` (first: ${r.tasks[0].n}, ${r.tasks[0].due ?? "no date"})` : "")); Widget.reloadAll() }} /> : null}
        {msg ? <Text font="caption">{msg}</Text> : null}
      </Section>
      <Section header={<Text>Google Calendar</Text>} footer={!edit.google ? undefined : <Text>Google Calendar on a computer → ⚙ Settings → your calendar → Integrate calendar → copy "Secret address in iCal format". It stays only on this phone.</Text>}>
        {!edit.google ? <Saved label="Address saved" onChange={() => setEdit(x => ({ ...x, google: true }))} /> : null}
        {edit.google ? <SecureField title="Address" value={ics} onChanged={setIcs} prompt="https://calendar.google.com/calendar/ical/…" /> : null}
        {edit.google ? <Button title="Save and test" action={saveIcs} disabled={!ics.trim()} /> : null}
        {edit.google && gcalUrl() ? <Button title="Cancel" action={() => { setIcs(""); setEdit(x => ({ ...x, google: false })) }} /> : null}
        {edit.google && gcalUrl() ? <Button title="Remove Google address" role="destructive" action={() => { clearIcs(); setIcs(""); setEdit(x => ({ ...x, google: true })); Widget.reloadAll(); setGmsg("Google address removed") }} /> : null}
        {gmsg ? <Text font="caption">{gmsg}</Text> : null}
      </Section>
      <Section header={<Text>iPhone Calendar</Text>} footer={<Text>Holidays and repeating events come from your iPhone Calendar, e.g. "Jewish Holidays" or "Israel Holidays".</Text>}>
        <Button title="Allow calendar access" action={async () => { try { await CalendarEvent.getAll(new Date(), new Date(Date.now() + 864e5)); setCmsg("Calendar access ✓") } catch (e: any) { setCmsg(String(e)) } }} />
        {cmsg ? <Text font="caption">{cmsg}</Text> : null}
      </Section>
      <Section header={<Text>Styler</Text>} footer={!edit.styler ? undefined : <Text>Paste the Styler key once. It unpacks your clothes photos on this phone only (the public code holds them encrypted). Then add a large widget with Parameter "styler".</Text>}>
        {!edit.styler ? <Saved label="Clothes added" onChange={() => setEdit(x => ({ ...x, styler: true }))} /> : null}
        {edit.styler ? <SecureField title="Key" value={skey} onChanged={setSkey} prompt="64 letters and digits" /> : null}
        {edit.styler ? <Button title="Add my clothes" disabled={!skey.trim()} action={async () => { setSmsg("Unpacking…"); const r = await installImages(skey); if (r === "ok") { setSkey(""); Widget.reloadAll(); setEdit(x => ({ ...x, styler: false })); setSmsg("Styler ready ✓ Add a large widget, Parameter styler") } else setSmsg("✗ " + r) }} /> : null}
        {edit.styler && !needsImages() ? <Button title="Cancel" action={() => { setSkey(""); setEdit(x => ({ ...x, styler: false })) }} /> : null}
        {smsg ? <Text font="caption">{smsg}</Text> : null}
      </Section>
      <Section header={<Text>Preview</Text>}>
        <Button title="Home · large" action={() => prev("systemLarge", "Home")} />
        <Button title="Tasks · medium" action={() => prev("systemMedium", "Tasks")} />
        <Button title="Tasks · large" action={() => prev("systemLarge", "Tasks")} />
        <Button title="Calendar · medium" action={() => prev("systemMedium", "Calendar")} />
        <Button title="Styler · large" action={() => prev("systemLarge", "Styler")} />
      </Section>
      {kept ? null : about}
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
