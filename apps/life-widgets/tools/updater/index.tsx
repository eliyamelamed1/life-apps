// One-time script: puts the new code into the LifeWidgets that is already on the phone. It asks for no secret and reads none.
import { Navigation, NavigationStack, Script, Widget, HStack, Image, Link, Text, Button, Spacer, List, Section, useState } from "scripting"
import { apply, findCopies, newer, Copy, Result } from "./update_lib"
import { PACK } from "./payload"

const look = (): { list: Copy[]; err: string } => { try { return { list: findCopies(FileManager.scriptsDirectory, Script.directory), err: "" } } catch (e: any) { return { list: [], err: String(e?.message ?? e) } } }

function Row({ c, r }: { c: Copy; r?: Result }) {
  const bad = r ? !r.ok : c.half, good = !bad && (r?.ok || !newer(PACK.version, c.version))
  return <HStack>
    <Text>{c.name}</Text><Spacer />
    <Text foregroundStyle={bad ? "systemRed" : good ? "systemGreen" : "secondaryLabel"}>{r && !r.ok ? "לא עודכן" : c.half && !r ? "לא הסתיים" : r?.ok ? `\u2066${c.version} → ${PACK.version}\u2069` : c.version}</Text>
    {good ? <Image systemName="checkmark.circle.fill" foregroundStyle="systemGreen" /> : null}
  </HStack>
}
function Update() {
  const dismiss = Navigation.useDismiss()
  const [{ list, err }, setFound] = useState(look), [res, setRes] = useState<Record<string, Result>>({}), [tries, setTries] = useState(0)
  const failed = list.map(c => res[c.dir]).filter(r => r && !r.ok) as Extract<Result, { ok: false }>[], bad = failed.find(r => !r.restored) ?? failed[0]
  const todo = list.filter(c => !res[c.dir]?.ok && (c.half || newer(PACK.version, c.version))), updated = list.filter(c => res[c.dir]?.ok)   // a newer copy is left alone
  const ready = list.length > 0 && !todo.length, names = list.map(c => c.name)
  const go = () => { // every older copy, so the one that holds the saved secrets is among them
    const out = { ...res }; for (const c of todo) out[c.dir] = apply(c, PACK.files)
    setRes(out); Widget.reloadAll()
  }
  const title = err ? "אין גישה לסקריפטים" : !list.length ? (tries ? "עדיין לא נמצא" : "לא נמצא LifeWidgets") : bad ? (updated.length ? "עודכן חלקית" : "העדכון לא הצליח")
    : ready ? (updated.length ? `עודכן לגרסה ${PACK.version}` : "הכול מעודכן") : todo.some(c => c.half) ? "העדכון לא הסתיים" : `גרסה ${PACK.version} מוכנה`
  const note = err ? "האפליקציה Scripting לא נתנה לקרוא את התיקייה." : !list.length ? "הוא לא מותקן ב-Scripting. צריך להתקין אותו פעם אחת." : bad ? (bad.restored ? "הגרסה הקודמת במקומה." : "העדכון נעצר באמצע. כדאי לנסות שוב.")
    : ready ? "לא למחוק את LifeWidgets: המחיקה מוחקת גם את הטוקן והכתובת." : "העדכון לא נוגע בטוקן ובכתובת."
  return <NavigationStack>
    <List navigationTitle="עדכון הווידג'ט" navigationBarTitleDisplayMode="inline" toolbar={{ cancellationAction: <Button title="סגירה" action={dismiss} /> }}>
      <Section footer={<Text>{note}</Text>}>
        <Text font="headline">{title}</Text>
        {err || bad ? <Text font="caption" foregroundStyle="secondaryLabel">{err || bad.err}</Text> : null}
        {list.map(c => <Row c={c} r={res[c.dir]} />)}
        {!list.length ? <Button title="לחפש שוב" action={() => { setFound(look()); setTries(tries + 1) }} /> : todo.length ? <Button title={bad ? "לנסות שוב" : todo.some(c => c.half) ? "לסיים את העדכון" : "לעדכן עכשיו"} action={go} /> : null}
      </Section>
      {ready ? <Section header={<Text>לבדוק שהטוקן שמור</Text>} footer={<Text>אמור להופיע Token saved. אם לא, מדביקים שם פעם אחת.</Text>}>
        {names.map(n => <Link url={Script.createRunURLScheme(n)}><Text>{names.length > 1 ? n : "לפתוח את LifeWidgets"}</Text></Link>)}
      </Section> : null}
      {ready ? <Section header={<Text>הווידג'ט הגדול במסך הבית</Text>}>
        <Text>1. מוסיפים ווידג'ט של Scripting בגודל Large</Text>
        <Text>{`2. לחיצה ארוכה, Edit Widget, וב-Script בוחרים ${names.length > 1 ? "את זה שהטוקן שמור בו" : names[0]}`}</Text>
        <Text>3. ב-Parameter כותבים home</Text>
      </Section> : null}
    </List>
  </NavigationStack>
}
async function run() { await Navigation.present({ element: <Update /> }); Script.exit() }
run()
