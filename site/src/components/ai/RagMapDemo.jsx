'use client'
import SystemMap from '../shared/SystemMap.jsx'
import { ragMapData } from './ragMapData.js'

export default function RagMapDemo() {
  return <SystemMap {...ragMapData} title="RAG in one map: two pipelines, one store, and a loop" />
}
