import { GlowButton } from '@/components/foundations/GlowButton/GlowButton'
import { useLayoutState } from '@/contexts/LayoutStateContext'
import { useMeowRelease } from '@/hooks/use-meow-release'
import { Release, useRelease } from '@/hooks/use-release'
import i18n, { getLanguageOption } from '@/i18n'
import {
  DetectionFailedSymbol,
  PLATFORMS,
  ResolvedPlatform,
  WINE_COMPATIBLE_PLATFORMS,
  detectPlatform,
} from '@/utils/detect'
import mdiAlertCircle from '@iconify/icons-mdi/alert-circle'
import mdiClose from '@iconify/icons-mdi/close'
import mdiDownload from '@iconify/icons-mdi/download'
import mdiLoading from '@iconify/icons-mdi/loading'
import mdiMonitor from '@iconify/icons-mdi/monitor'
import type { IconifyIcon } from '@iconify/react'
import { Icon } from '@iconify/react'

import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Component,
  type ComponentType,
  FC,
  ReactNode,
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  Trans,
  WithTranslation,
  useTranslation,
  withTranslation,
} from 'react-i18next'
import { useMount } from 'react-use'

// 下载区各按钮统一的最小高度类，保证一排按钮高度一致
const downloadButtonClassName =
  'min-h-[4.75rem] items-center max-[400px]:text-lg max-[400px]:px-4'

// 下载区按钮的列容器：按钮 + 底部等高文字槽位（架构提示或占位），
// 保证各列高度、对齐一致
const DownloadButtonColumn: FC<{
  footer?: ReactNode
  children: ReactNode
}> = ({ footer, children }) => (
  <div className="flex flex-col items-center gap-1">
    {children}
    <div className="min-h-5 mt-1 text-xs">{footer}</div>
  </div>
)

interface DownloadStateProps {
  icon: IconifyIcon
  iconClassName?: string
  title: ReactNode
  className?: string
  isCurrentPlatform?: boolean
}

export const DownloadState: FC<DownloadStateProps> = forwardRef<
  HTMLDivElement,
  DownloadStateProps
>(
  (
    { icon, iconClassName, title, className, isCurrentPlatform = false },
    ref,
  ) => {
    return (
      <motion.div
        className={clsx(
          'flex py-6 px-5 flex-col items-center justify-center font-normal transition-colors duration-300',
          'dark:text-white',
          'text-stone-800',
          className,
          isCurrentPlatform &&
            'allin-download-button rounded-lg relative isolate overflow-hidden *:relative *:z-10 dark:text-white text-stone-800',
        )}
        {...{
          exit: {
            scale: 0.9,
            opacity: 0,
          },
          initial: {
            scale: 0,
            opacity: 0,
          },
          animate: {
            scale: 1,
            opacity: 1,
          },
          transition: {
            type: 'spring',
            stiffness: 500,
            damping: 30,
          },
        }}
        ref={ref}
      >
        <div className="flex items-center -ml-1">
          <Icon
            className={clsx(iconClassName, 'transition-colors duration-300')}
            icon={icon}
            fontSize="28px"
          />
          <span className="ml-2 transition-colors duration-300">{title}</span>
        </div>
      </motion.div>
    )
  },
)
DownloadState.displayName = 'DownloadState'

type DownloadDetectionStates =
  | {
      state: 'idle'
    }
  | {
      state: 'downloading'
    }

type CompatibilityConfirmReason = 'detectWrong' | 'otherDevice'

const CompatibilityConfirmModal: FC<{
  open: boolean
  title: string
  warning: string
  detectWrongActionText: string
  detectWrongDescription: ReactNode
  otherDeviceActionText: string
  otherDeviceDescription: ReactNode
  cancelText: string
  onClose: () => void
  onSelectReason: (reason: CompatibilityConfirmReason) => void
}> = ({
  open,
  title,
  warning,
  detectWrongActionText,
  detectWrongDescription,
  otherDeviceActionText,
  otherDeviceDescription,
  cancelText,
  onClose,
  onSelectReason,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.button
            type="button"
            aria-label={cancelText}
            className="absolute inset-0 bg-black/45"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={clsx(
              'relative w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl border p-5 shadow-2xl',
              'dark:bg-zinc-900/95 dark:border-zinc-700 dark:text-zinc-100',
              'bg-white/95 border-stone-200 text-stone-900',
            )}
          >
            <div className="flex items-start gap-3">
              <Icon
                icon={mdiAlertCircle}
                className="mt-0.5 shrink-0 text-orange-500"
                width="22"
                height="22"
              />
              <div className="space-y-3">
                <h3 className="text-base font-semibold dark:text-zinc-50 text-stone-900">
                  {title}
                </h3>
                <p className="text-sm leading-6 dark:text-zinc-200 text-stone-700">
                  {warning}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <button
                type="button"
                className={clsx(
                  'w-full text-left rounded-xl border p-3 transition-colors',
                  'dark:border-zinc-700 dark:hover:bg-zinc-800/70',
                  'border-stone-200 hover:bg-stone-100/80',
                )}
                onClick={() => onSelectReason('detectWrong')}
              >
                <div className="text-sm font-medium">
                  {detectWrongActionText}
                </div>
                <div className="mt-1 text-xs dark:text-zinc-300 text-stone-600">
                  {detectWrongDescription}
                </div>
              </button>

              <button
                type="button"
                className={clsx(
                  'w-full text-left rounded-xl border p-3 transition-colors',
                  'dark:border-zinc-700 dark:hover:bg-zinc-800/70',
                  'border-stone-200 hover:bg-stone-100/80',
                )}
                onClick={() => onSelectReason('otherDevice')}
              >
                <div className="text-sm font-medium">
                  {otherDeviceActionText}
                </div>
                <div className="mt-1 text-xs dark:text-zinc-300 text-stone-600">
                  {otherDeviceDescription}
                </div>
              </button>
            </div>

            <div className="mt-4 flex justify-end">
              <GlowButton
                translucent
                bordered
                onClick={onClose}
                className="allin-download-button relative dark:text-white text-stone-800 isolate overflow-hidden *:relative *:z-10"
              >
                <span className="px-2 py-0.5 text-sm font-semibold">
                  {cancelText}
                </span>
              </GlowButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const CompatibilityFinalConfirmModal: FC<{
  open: boolean
  title: string
  message: ReactNode
  confirmText: string
  cancelText: string
  onClose: () => void
  onConfirm: () => void
}> = ({
  open,
  title,
  message,
  confirmText,
  cancelText,
  onClose,
  onConfirm,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-60 flex items-center justify-center px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.button
            type="button"
            aria-label={cancelText}
            className="absolute inset-0 bg-black/55"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={clsx(
              'relative w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border p-5 shadow-2xl',
              'dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-100',
              'bg-white border-stone-200 text-stone-900',
            )}
          >
            <div className="flex items-start gap-3">
              <Icon
                icon={mdiAlertCircle}
                className="mt-0.5 shrink-0 text-orange-500"
                width="22"
                height="22"
              />
              <div className="space-y-3">
                <h3 className="text-base font-semibold dark:text-zinc-50 text-stone-900">
                  {title}
                </h3>
                <p className="text-sm leading-6 dark:text-zinc-200 text-stone-700">
                  {message}
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 max-sm:flex-col">
              <GlowButton
                bordered
                onClick={onConfirm}
                className="justify-center"
              >
                <span className="px-2 py-0.5 text-sm whitespace-normal">
                  {confirmText}
                </span>
              </GlowButton>
              <GlowButton
                translucent
                bordered
                onClick={onClose}
                className="allin-download-button relative justify-center isolate overflow-hidden *:relative *:z-10"
              >
                <span className="px-2 py-0.5 text-sm font-semibold">
                  {cancelText}
                </span>
              </GlowButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const AllPlatformsModal: FC<{
  open: boolean
  title: string
  warning: string
  onClose: () => void
  onConfirm: () => void
}> = ({ open, title, warning, onClose, onConfirm }) => {
  const { t } = useTranslation()
  const closeLabel = t(
    'release.platformDetect.archIncompatibleConfirm.actions.cancel',
  )

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.button
            type="button"
            aria-label={closeLabel}
            className="absolute inset-0 bg-black/45"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={clsx(
              'relative w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl border p-5 shadow-2xl',
              'dark:bg-zinc-900/95 dark:border-zinc-700 dark:text-zinc-100',
              'bg-white/95 border-stone-200 text-stone-900',
            )}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold dark:text-zinc-50 text-stone-900">
                {title}
              </h3>
              <button
                type="button"
                aria-label={closeLabel}
                onClick={onClose}
                className="p-1 rounded-lg hover:bg-stone-200/60 dark:hover:bg-zinc-700/60 transition-colors"
              >
                <Icon
                  icon={mdiClose}
                  width="18"
                  height="18"
                  className="opacity-50"
                />
              </button>
            </div>

            <div className="flex items-start gap-3 mb-4">
              <Icon
                icon={mdiAlertCircle}
                className="mt-0.5 shrink-0 text-orange-500"
                width="20"
                height="20"
              />
              <p className="text-sm leading-6 dark:text-zinc-200 text-stone-700">
                {warning}
              </p>
            </div>

            <div className="mt-4 flex justify-end gap-2 max-sm:flex-col">
              <GlowButton
                translucent
                bordered
                onClick={onClose}
                className="justify-center"
              >
                <span className="px-3 py-1 text-sm">
                  {t(
                    'release.platformDetect.archIncompatibleConfirm.actions.cancel',
                  )}
                </span>
              </GlowButton>
              <GlowButton
                bordered
                onClick={onConfirm}
                className="justify-center"
              >
                <span className="px-3 py-1 text-sm whitespace-normal">
                  {t('release.buttonLabels.showPlatforms')}
                </span>
              </GlowButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const DownloadButton: FC<{
  platform: ResolvedPlatform
  requiresCompatibilityConfirm?: boolean
  detectedPlatformLabel?: string | null
  isCurrentPlatform?: boolean
}> = ({
  platform,
  requiresCompatibilityConfirm = false,
  detectedPlatformLabel,
  isCurrentPlatform = false,
}) => {
  const { t } = useTranslation()
  const href = platform.href

  const [loadState, setLoadState] = useState<DownloadDetectionStates>({
    state: 'idle',
  })
  const [compatibilityModalOpen, setCompatibilityModalOpen] = useState(false)
  const [finalConfirmReason, setFinalConfirmReason] =
    useState<CompatibilityConfirmReason | null>(null)

  const selectedPlatformLabel = useMemo(
    () => [t(platform.platform.title), t(platform.platform.subtitle)].join(' '),
    [platform.platform.subtitle, platform.platform.title, t],
  )
  const recommendedPlatformLabel = useMemo(
    () => detectedPlatformLabel || t('release.platformDetect.failure'),
    [detectedPlatformLabel, t],
  )
  const downloadMAA = () => {
    setLoadState({ state: 'downloading' })
    window.location.href = href
  }

  const handleDownloadClick = () => {
    if (requiresCompatibilityConfirm) {
      setFinalConfirmReason(null)
      setCompatibilityModalOpen(true)
      return
    }

    downloadMAA()
  }

  const handleCompatibilityConfirm = () => {
    if (!finalConfirmReason) {
      return
    }
    console.warn('download started with incompatible architecture', {
      reason: finalConfirmReason,
      selectedPlatformLabel,
      recommendedPlatformLabel,
    })
    setFinalConfirmReason(null)
    setCompatibilityModalOpen(false)
    downloadMAA()
  }

  const handleSelectCompatibilityReason = (
    reason: CompatibilityConfirmReason,
  ) => {
    setFinalConfirmReason(reason)
  }

  const handleCloseCompatibilityFlow = () => {
    setFinalConfirmReason(null)
    setCompatibilityModalOpen(false)
  }

  useEffect(() => {
    if (!compatibilityModalOpen && !finalConfirmReason) {
      return
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setFinalConfirmReason(null)
        setCompatibilityModalOpen(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [compatibilityModalOpen, finalConfirmReason])

  if (loadState.state === 'idle') {
    return (
      <>
        <GlowButton
          bordered
          onClick={handleDownloadClick}
          className={clsx(
            downloadButtonClassName,
            isCurrentPlatform &&
              'allin-download-button relative isolate overflow-hidden dark:text-white text-stone-800 *:relative *:z-10',
          )}
        >
          <div className="flex flex-col items-start whitespace-normal text-left">
            <div className="flex items-center -ml-1">
              <Icon
                icon={platform.platform.icon}
                fontSize="28px"
                className="shrink-0"
              />
              <span className="ml-2">
                {t(platform.platform.title)}
                <span className="mx-1 text-sm">
                  {t(platform.platform.subtitle)}
                </span>
                {t('release.buttonLabels.download')}
              </span>
            </div>
            <div className="flex items-center mt-1 mb-0.5 ml-8 text-sm">
              <span>{platform.releaseName}</span>
              {platform.downloadCount && (
                <>
                  <Icon icon={mdiDownload} className="ml-2 mr-0.5" />
                  <span>
                    {platform.downloadCount
                      ? platform.downloadCount.toLocaleString()
                      : '—'}
                  </span>
                </>
              )}
            </div>
          </div>
        </GlowButton>
        <CompatibilityConfirmModal
          open={compatibilityModalOpen && !finalConfirmReason}
          title={t('release.platformDetect.archIncompatibleConfirm.title')}
          warning={t('release.platformDetect.archIncompatibleConfirm.warning', {
            selected: selectedPlatformLabel,
            recommended: recommendedPlatformLabel,
          })}
          detectWrongActionText={t(
            'release.platformDetect.archIncompatibleConfirm.actions.detectWrong',
          )}
          detectWrongDescription={
            <Trans
              i18nKey="release.platformDetect.archIncompatibleConfirm.final.detectWrong"
              values={{
                selected: selectedPlatformLabel,
              }}
              components={{
                1: <strong className="font-semibold" />,
              }}
            />
          }
          otherDeviceActionText={t(
            'release.platformDetect.archIncompatibleConfirm.actions.otherDevice',
          )}
          otherDeviceDescription={
            <Trans
              i18nKey="release.platformDetect.archIncompatibleConfirm.final.otherDevice"
              values={{
                selected: selectedPlatformLabel,
              }}
              components={{
                1: <strong className="font-semibold" />,
              }}
            />
          }
          cancelText={t(
            'release.platformDetect.archIncompatibleConfirm.actions.cancel',
          )}
          onClose={handleCloseCompatibilityFlow}
          onSelectReason={handleSelectCompatibilityReason}
        />
        <CompatibilityFinalConfirmModal
          open={compatibilityModalOpen && !!finalConfirmReason}
          title={t('release.platformDetect.archIncompatibleConfirm.title')}
          message={
            finalConfirmReason === 'otherDevice' ? (
              <Trans
                i18nKey="release.platformDetect.archIncompatibleConfirm.final.otherDevice"
                values={{
                  selected: selectedPlatformLabel,
                }}
                components={{
                  1: <strong className="font-semibold" />,
                }}
              />
            ) : (
              <Trans
                i18nKey="release.platformDetect.archIncompatibleConfirm.final.detectWrong"
                values={{
                  selected: selectedPlatformLabel,
                }}
                components={{
                  1: <strong className="font-semibold" />,
                }}
              />
            )
          }
          confirmText={t(
            'release.platformDetect.archIncompatibleConfirm.actions.confirm',
          )}
          cancelText={t(
            'release.platformDetect.archIncompatibleConfirm.actions.cancel',
          )}
          onClose={handleCloseCompatibilityFlow}
          onConfirm={handleCompatibilityConfirm}
        />
      </>
    )
  } else if (loadState.state === 'downloading') {
    return (
      <DownloadState
        iconClassName="animate-spin"
        icon={mdiLoading}
        title={
          <div className="flex items-center gap-4">
            <span>{t('release.download.downloadingFromGithub')}</span>
          </div>
        }
        className="tabular-nums"
        isCurrentPlatform={isCurrentPlatform}
      />
    )
  } else {
    return (
      <DownloadState
        icon={mdiAlertCircle}
        title={t('release.download.invalidState')}
        isCurrentPlatform={isCurrentPlatform}
      />
    )
  }
}

export const DownloadButtons: FC<{
  release: Release
  meowRelease?: Release
}> = ({ release, meowRelease }) => {
  const { t } = useTranslation()
  const { isWidthOverflow } = useLayoutState()

  const [viewAll, setViewAll] = useState(false)
  const [allPlatformsModalOpen, setAllPlatformsModalOpen] = useState(false)
  const [envPlatformId, setCurrentPlatformId] = useState<
    string | typeof DetectionFailedSymbol | null
  >(null)

  useMount(async () => {
    const platformId = await detectPlatform()
    setCurrentPlatformId(platformId ?? null)
  })

  const validPlatforms = useMemo(
    () =>
      PLATFORMS.reduce((acc, platform) => {
        const source = platform.source === 'meow' ? meowRelease : release
        const asset = source ? platform.assetMatcher(source) : undefined
        if (source && asset) {
          acc.push({
            platform,
            href: asset.browser_download_url,
            releaseName: source.name,
            // 与 MAA 本体保持一致，不展示 MAA-Meow 的下载量
            downloadCount:
              platform.source === 'meow' ? undefined : asset.download_count,
          })
        } else if (platform.fallbackHref) {
          acc.push({
            platform,
            href: platform.fallbackHref,
            releaseName: null,
          })
        }
        return acc
      }, [] as ResolvedPlatform[]),
    [meowRelease, release],
  )

  const detectedPlatform = useMemo(
    () =>
      validPlatforms.find((platform) => platform.platform.id === envPlatformId),
    [envPlatformId, validPlatforms],
  )

  const detectedPlatformLabel = useMemo(() => {
    // 即使本次发布缺少对应的安装包，也能在架构确认中显示检测结果。
    const platform = PLATFORMS.find((p) => p.id === envPlatformId)
    if (!platform) {
      return null
    }

    return [t(platform.title), t(platform.subtitle)].filter(Boolean).join(' ')
  }, [envPlatformId, t])

  // 检测到 Linux 时，同架构的 Windows 版可通过 Wine 运行：
  // 与当前平台一样默认展示，且不触发架构不兼容确认
  const wineCompatiblePlatformId =
    typeof envPlatformId === 'string'
      ? WINE_COMPATIBLE_PLATFORMS[envPlatformId]
      : undefined
  const wineCompatiblePlatform = useMemo(
    () =>
      validPlatforms.find(
        (platform) => platform.platform.id === wineCompatiblePlatformId,
      ),
    [validPlatforms, wineCompatiblePlatformId],
  )

  const renderPlatformButton = useCallback(
    (platform: ResolvedPlatform) => {
      const isCurrentPlatform = platform.platform.id === envPlatformId
      const isWineCompatiblePlatform =
        platform.platform.id === wineCompatiblePlatformId
      const shouldConfirmIncompatibleDownload =
        !!envPlatformId &&
        envPlatformId !== DetectionFailedSymbol &&
        !isCurrentPlatform &&
        !isWineCompatiblePlatform

      // 按钮下方的提示槽位：当前平台留空；Wine 兼容平台常驻运行环境提示；
      // 其余平台仅在展开其他平台后显示红色警告
      let footer: ReactNode = null
      if (isWineCompatiblePlatform) {
        footer = (
          <span className="inline-flex whitespace-nowrap text-black/70 dark:text-white/70">
            {t('release.platformDetect.wineCompatible')}
          </span>
        )
      } else if (!isCurrentPlatform) {
        footer = (
          <motion.span
            className="inline-flex items-center whitespace-nowrap text-red-700 dark:text-red-300"
            initial={{ opacity: 0, y: -10 }}
            animate={viewAll ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
            transition={{
              duration: 0.4,
              ease: 'easeOut',
              delay: viewAll ? 0.3 : 0,
            }}
            style={{ display: 'inline-flex' }}
          >
            <Icon
              icon={mdiAlertCircle}
              className="mr-1 shrink-0"
              width="14"
              height="14"
            />
            {t('release.platformDetect.archIncompatible')}
          </motion.span>
        )
      }

      return (
        <motion.div layout key={platform.platform.id}>
          <DownloadButtonColumn footer={footer}>
            <DownloadButton
              platform={platform}
              requiresCompatibilityConfirm={shouldConfirmIncompatibleDownload}
              detectedPlatformLabel={detectedPlatformLabel}
              isCurrentPlatform={isCurrentPlatform}
            />
          </DownloadButtonColumn>
        </motion.div>
      )
    },
    [
      detectedPlatformLabel,
      envPlatformId,
      viewAll,
      t,
      wineCompatiblePlatformId,
    ],
  )

  const innerContent = useMemo<React.ReactNode>(() => {
    if (!envPlatformId || envPlatformId === DetectionFailedSymbol) {
      // 检测失败
      return (
        <DownloadState
          key="detect-failed"
          icon={mdiAlertCircle}
          title={t('release.platformDetect.failure')}
        />
      )
    }

    const platform = validPlatforms.find(
      (platform) => platform.platform.id === envPlatformId,
    )

    if (!platform) {
      // 检测到但不支持
      return (
        <DownloadState
          key="unsupported"
          icon={mdiAlertCircle}
          title={t('release.platformDetect.failure')}
        />
      )
    }

    // 检测成功且支持
    return renderPlatformButton(platform)
  }, [validPlatforms, envPlatformId, renderPlatformButton, t])

  const [os, arch] = useMemo(() => {
    if (!envPlatformId) return ['unknown', 'unknown']
    return envPlatformId
      .toString()
      .replace(/macos-universal/i, 'macos-arm64')
      .split('-')
  }, [envPlatformId])

  const mirrorchyanAvailable = useMemo(() => {
    return os === 'windows' || os === 'macos' || os === 'android'
  }, [os])

  if (!envPlatformId) {
    return (
      <DownloadState
        iconClassName="animate-spin"
        icon={mdiLoading}
        title={t('release.platformDetect.detecting')}
      />
    )
  }

  const mirrorchyanLang = getLanguageOption(i18n.language).mirrorchyanLang
  const mirrorchyanPlatformQuery =
    os === 'android' ? 'os=android' : `os=${os}&arch=${arch}`

  const renderMirrorchyanButton = (className?: string) => (
    <GlowButton
      bordered
      className={className}
      href={`https://mirrorchyan.com/${mirrorchyanLang}/projects?rid=MAA&${mirrorchyanPlatformQuery}&channel=stable&source=maaplus-download`}
    >
      <div className="text-sm whitespace-normal">
        <p>
          <i>{t('release.buttonLabels.mirrorchyanCDKPrompt')}</i>
        </p>
        <p>
          <i>{t('release.buttonLabels.mirrorchyanDownload')}</i>
        </p>
      </div>
    </GlowButton>
  )

  const togglePlatforms = () => {
    if (viewAll) {
      setViewAll(false)
    } else {
      setAllPlatformsModalOpen(true)
    }
  }

  const allPlatformsModal = (
    <AllPlatformsModal
      open={allPlatformsModalOpen}
      title={t('release.buttonLabels.viewAllPlatforms')}
      warning={t('release.buttonLabels.viewAllWarning')}
      onClose={() => setAllPlatformsModalOpen(false)}
      onConfirm={() => {
        setAllPlatformsModalOpen(false)
        setViewAll(true)
      }}
    />
  )

  // 窄屏优先显示本机或 Wine 兼容包，两者都没有时才提供跨设备入口。
  if (isWidthOverflow) {
    if (!detectedPlatform && !wineCompatiblePlatform) {
      return (
        <>
          <p className="text-center text-sm font-normal text-slate-700 dark:text-slate-200">
            {t('release.platformDetect.noPackage')}
          </p>
          <button
            type="button"
            aria-expanded={viewAll}
            onClick={togglePlatforms}
            className="flex items-center justify-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-base font-medium text-white shadow-md hover:bg-sky-900 active:bg-sky-950 dark:bg-sky-300 dark:text-slate-950 dark:hover:bg-sky-200 dark:active:bg-sky-100"
          >
            <Icon icon={mdiMonitor} className="shrink-0" width="21" />
            {viewAll
              ? t('release.buttonLabels.collapse')
              : t('release.buttonLabels.otherDevice')}
          </button>
          {allPlatformsModal}
          {viewAll && (
            <div className="grid w-full max-w-sm gap-2">
              {validPlatforms.map((platform) => (
                <DownloadButton
                  key={platform.platform.id}
                  platform={platform}
                  requiresCompatibilityConfirm={
                    envPlatformId !== DetectionFailedSymbol
                  }
                  detectedPlatformLabel={detectedPlatformLabel}
                />
              ))}
            </div>
          )}
        </>
      )
    }

    return (
      <>
        {detectedPlatform && (
          <DownloadButton platform={detectedPlatform} isCurrentPlatform />
        )}
        {wineCompatiblePlatform && renderPlatformButton(wineCompatiblePlatform)}
        {detectedPlatform && mirrorchyanAvailable && renderMirrorchyanButton()}
      </>
    )
  }

  // 原来的逻辑是 当`ViewAll=true`时使用`allPlatformDownloadBtns`进行替换，把整个第一行（下载，查看全部，mirror酱）替换为全部平台的下载渠道按钮。
  // 下面的按钮因为`!viewAll`便不再渲染。我将渲染逻辑进行了修改，`ViewAll=true`时不再进行替换，而是根据其值展示和收起相关按钮。
  // 对原来的进行排版，原来只用一个`motion.div`将所有按钮放在了一起，现在将组件使用`AnimatePresence`进行分组并设置对应的动画。
  // 去掉了条件渲染，改为隐藏和显示相关按钮。
  return (
    // 外层容器：改为纵向排列 (flex-col)，负责控制上下两排的整体高度和间距
    <motion.div
      layout="position" // ✅ 防止高度参与 layout 计算
      className="w-full flex flex-col justify-center items-center gap-x-4"
    >
      {/* 第一排 */}
      <motion.div
        layout
        className="w-full flex flex-wrap justify-center items-center gap-4"
      >
        <AnimatePresence mode="popLayout">
          {innerContent}

          {wineCompatiblePlatform &&
            renderPlatformButton(wineCompatiblePlatform)}

          {mirrorchyanAvailable && (
            <motion.div
              layout
              key="mirrorchyan"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
            >
              <DownloadButtonColumn>
                {renderMirrorchyanButton(downloadButtonClassName)}
              </DownloadButtonColumn>
            </motion.div>
          )}

          {/* view all 按钮 */}
          <motion.div
            layout
            key="view-all-switch"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="flex items-center gap-4"
          >
            <DownloadButtonColumn>
              <GlowButton
                bordered
                className="items-center"
                onClick={togglePlatforms}
              >
                <div className="text-base">
                  {viewAll
                    ? t('release.buttonLabels.collapse')
                    : t('release.buttonLabels.viewAll')}
                </div>
              </GlowButton>
            </DownloadButtonColumn>
            {allPlatformsModal}
          </motion.div>
        </AnimatePresence>
      </motion.div>
      {/* 原先的条件渲染会导致dom出现和消失，因此父容器在做layout动画的同时，子元素在做height动画。动画结束后，dom消失，layout再次计算位置进行跳跃。*/}
      {/*这里便把条件渲染给去掉了，改成根据`viewAll`的值使用不同的动画。*/}
      <motion.div
        key="view-all-content"
        inert={!viewAll}
        initial={false} // ✅ 防止首次动画
        animate={
          viewAll
            ? { opacity: 1, height: 'auto', overflow: 'visible' }
            : { opacity: 0, height: 0, overflow: 'hidden' }
        }
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="w-full flex flex-wrap justify-center gap-4"
      >
        {validPlatforms
          .filter(
            (p) =>
              p.platform.id !== envPlatformId &&
              p.platform.id !== wineCompatiblePlatformId,
          )
          .map(renderPlatformButton)}
      </motion.div>
    </motion.div>
  )
}

interface Props extends WithTranslation {
  children?: React.ReactNode
}

export const HomeActionsReleaseErrorBoundary: ComponentType<
  Pick<Props, 'children'>
> = withTranslation()(
  class HomeActionsReleaseErrorBoundary extends Component<Props> {
    state = {
      error: null as Error | null,
    }

    componentDidCatch(error: Error) {
      this.setState({ error })
    }

    render() {
      const { error } = this.state
      if (error) {
        const { t } = this.props
        return (
          <div className="flex flex-col items-center gap-3 py-4 text-center text-stone-800 dark:text-white">
            <div role="alert" className="flex items-center gap-2 text-balance">
              <Icon icon={mdiAlertCircle} className="shrink-0" width="22" />
              {t('release.buttonLabels.versionInfoLoadingError')}
            </div>
            <GlowButton
              translucent
              bordered
              href="https://github.com/MaaAssistantArknights/MaaAssistantArknights/releases"
            >
              <span className="text-base whitespace-normal text-balance">
                {t('release.buttonLabels.downloadFromGitHub')}
              </span>
            </GlowButton>
          </div>
        )
      }

      return this.props.children
    }
  },
)

export const HomeActionsRelease: FC = () => {
  const { data } = useRelease()
  const { data: meowRelease } = useMeowRelease()
  return (
    <>{data && <DownloadButtons release={data} meowRelease={meowRelease} />}</>
  )
}
