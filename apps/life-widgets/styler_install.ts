// Setup only: unpacks the encrypted Styler images into the folder the widget reads.
import { open } from "./styler_crypto"
import { PACK } from "./styler_assets"
import { imgDir } from "./styler_store"

/** the pack this phone has unpacked (its sum); differs after an update with new images */
export const installedSum = () => Storage.get("styler_sum") as string | null
export const needsImages = () => installedSum() !== PACK.sum
/** unpack the encrypted images with the key; keeps the key in the Keychain for later updates */
export async function installImages(keyHex: string): Promise<string> {
  let files
  try { files = open(PACK as any, keyHex) } catch (e: any) { return String(e?.message ?? e) }
  const dir = imgDir()
  if (await FileManager.exists(dir)) await FileManager.remove(dir)
  await FileManager.createDirectory(dir, true)
  for (const [name, bytes] of Object.entries(files)) await FileManager.writeAsBytes(dir + "/" + name, bytes)
  Keychain.set("styler_key", keyHex.trim())
  Storage.set("styler_sum", PACK.sum)
  return "ok"
}
/** after a script update with new images: unpack again with the saved key */
export async function refreshImages(): Promise<void> {
  const k = Keychain.get("styler_key"); if (k && needsImages()) await installImages(k)
}
