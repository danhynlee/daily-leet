import { useSyncExternalStore } from 'react'
import { newSave, type Save } from './rules'

// Progress lives in this browser until accounts exist.
const KEY = 'daily-leet'
const listeners = new Set<() => void>()

function load(): Save {
  try {
    return { ...newSave(), ...JSON.parse(localStorage.getItem(KEY)!) }
  } catch {
    return newSave()
  }
}

let save = load()

export const getSave = () => save

export function update(change: (draft: Save) => void) {
  const draft = structuredClone(save)
  change(draft)
  save = draft
  try {
    localStorage.setItem(KEY, JSON.stringify(save))
  } catch {
    // Storage is full or blocked: the game still works until the page closes.
  }
  listeners.forEach(notify => notify())
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

export const useSave = () => useSyncExternalStore(subscribe, getSave)
