'use client'
import SystemMap from '../shared/SystemMap.jsx'
import { notionMapData } from './notionMapData.js'

export default function NotionMapDemo() {
  return <SystemMap {...notionMapData} title="Notion in one map: clients, edge, services, the records, and the copies" />
}
