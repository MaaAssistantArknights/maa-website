import { useLayoutState } from '@/contexts/LayoutStateContext'
import { useTheme } from '@/contexts/ThemeContext'
import { ErrorBoundary } from '@sentry/react'

import { motion } from 'framer-motion'
import { FC, Suspense, lazy, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useWindowSize } from 'react-use'

import { AnimatedBlobs } from './AnimatedBlobs/AnimatedBlobs'
import { HomeActions } from './HomeActions/HomeActions'
import { HomeHeroHeader } from './HomeHeroHeader/HomeHeroHeader'
import { HomeLinks } from './HomeLinks/HomeLinks'

const ScreenshotsCanvas = lazy(() => import('./Screenshots/Screenshots'))

export const HomeHero: FC = () => {
  const { t, i18n } = useTranslation()

  const linkRef = useRef<HTMLDivElement | null>(null)
  const windowDimensions = useWindowSize()
  const { isWidthOverflow } = useLayoutState()
  const { theme } = useTheme()
  const [showLinks, setShowLinks] = useState(false)

  return (
    <div key={theme} className="flex min-h-full flex-col">
      <AnimatedBlobs />
      <motion.div
        key={i18n.language}
        className={
          isWidthOverflow
            ? 'relative order-1 flex flex-1 items-center overflow-hidden'
            : 'absolute h-full w-full flex items-center'
        }
        initial={{ opacity: 0, y: 50, filter: 'blur(10px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
      >
        {/* 窄屏按标题和下载区之间的剩余空间缩放。截图约占画布高度的 35%，中心略偏上。 */}
        <section
          className={`absolute w-full ${isWidthOverflow ? 'h-[min(86vmin,220%)] translate-y-[6%]' : 'h-[100vmin]'}`}
        >
          {windowDimensions.height >= 768 && (
            <ErrorBoundary
              fallback={
                <div className="absolute inset-0 dark:bg-black/50 bg-gray-500/30 flex items-center justify-center">
                  <div
                    className={`${theme === 'dark' ? 'text-white/50' : 'text-gray-800/70'} text-sm font-semibold`}
                  >
                    {t('screenshots.render.failure')}
                  </div>
                </div>
              }
            >
              <Suspense fallback={null}>
                <ScreenshotsCanvas />
              </Suspense>
            </ErrorBoundary>
          )}
        </section>
      </motion.div>

      <HomeHeroHeader />

      <HomeActions
        toggleLinks={() => setShowLinks(!showLinks)}
        showLinks={showLinks}
      />
      <HomeLinks
        ref={linkRef}
        showLinks={showLinks}
        onClose={() => setShowLinks(false)}
      />
    </div>
  )
}
