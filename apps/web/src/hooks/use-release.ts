import type { Endpoints } from '@octokit/types'

import useSWR from 'swr'

export type ReleaseAsset =
  Endpoints['GET /repos/{owner}/{repo}/releases/latest']['response']['data']['assets'][number] & {
    mirrors: string[]
  }

export type Release = Omit<
  Endpoints['GET /repos/{owner}/{repo}/releases/latest']['response']['data'],
  'assets'
> & {
  assets: ReleaseAsset[]
}

const fetchRelease = async (url: string): Promise<Release> => {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10_000)
  try {
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) {
      throw new Error(`MAA API responded with ${response.status}`)
    }
    const data = await response.json()
    if (!Array.isArray(data?.details?.assets) || !data.details.assets.length) {
      throw new Error('Unexpected MAA release payload')
    }
    return data.details
  } finally {
    clearTimeout(timeout)
  }
}

export const useRelease = () =>
  useSWR<Release>(
    'https://api.maa.plus/MaaAssistantArknights/api/version/stable.json',
    fetchRelease,
  )
