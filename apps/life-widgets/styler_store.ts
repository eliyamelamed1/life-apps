// Styler widget state (Storage) and where its images live (app-group folder, readable by widgets).
// Kept small: widget taps load this file, so the image pack is NOT imported here (see styler_install.ts).
import { load, St, WXM, Look } from "./styler_lib"
import { createScorer } from "./styler_scorer"

const KEY = "styler"
export const getSt = (): St => load(Storage.get(KEY))
export const setSt = (st: St) => Storage.set(KEY, st)
export const imgDir = () => FileManager.appGroupDocumentsDirectory + "/styler"
export const imgPath = (f: string) => imgDir() + "/" + f
export const scorer = (st: St) => createScorer({ pref: st.pref, mode: "day", band: WXM[new Date().getMonth()] }).scoreLook as (g: Look) => number

