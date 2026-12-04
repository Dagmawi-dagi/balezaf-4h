import { defineNitroPlugin } from 'nitropack/runtime'
import { loadEnv } from '../utils/env'

export default defineNitroPlugin(() => {
  loadEnv()
})
