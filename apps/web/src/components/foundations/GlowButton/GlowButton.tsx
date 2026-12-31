import { useLayoutState } from '@/contexts/LayoutStateContext'
import { useTheme } from '@/contexts/ThemeContext'

import clsx from 'clsx'
import { MotionProps, motion } from 'framer-motion'
import { FC, MouseEventHandler, ReactNode } from 'react'

import moduleStyles from './GlowButton.module.css'

type GlowButtonProps = {
  children?: ReactNode
  translucent?: boolean
  bordered?: boolean
  href?: string
  onClick?: MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>
  className?: string
}

export const GlowButton: FC<GlowButtonProps> = ({
  children,
  translucent,
  bordered,
  href,
  onClick,
  className,
}) => {
  const { theme } = useTheme()
  const { disableLayoutMotion } = useLayoutState()

  const motionConfig: MotionProps = {
    whileHover: {
      scale: 1.05,
      backgroundColor:
        theme === 'dark'
          ? translucent
            ? 'rgba(39, 39, 42, 0.45)'
            : 'rgba(39, 39, 42, 0.8)'
          : translucent
            ? 'rgba(229, 229, 229, 0.45)'
            : 'rgba(229, 229, 229, 0.8)',
    },
    whileTap: {
      scale: 0.95,
      backgroundColor:
        theme === 'dark' ? 'rgba(39, 39, 42, 0.7)' : 'rgba(229, 229, 229, 0.7)',
    },
    exit: {
      scale: 0.4,
      opacity: 0,
      filter: 'blur(10px)',
    },
    initial: {
      scale: 0.4,
      opacity: 0,
      filter: 'blur(10px)',
    },
    animate: {
      scale: 1,
      opacity: 1,
      filter: 'blur(0px)',
    },
    transition: {
      type: 'spring',
      stiffness: 200,
      damping: 30,
      mass: 0.8,
      background: { type: 'tween', duration: 0.2 },
      color: { type: 'tween', duration: 0.2 },
    },
  }

  const sharedProps = {
    ...motionConfig,
    layout: !disableLayoutMotion,
    onClick,
    className: clsx(
      moduleStyles.root,
      href && moduleStyles.link,
      !translucent && 'dark:bg-slate-900/90 bg-stone-100/90',
      translucent &&
        'dark:bg-slate-900/40 bg-stone-50/40 backdrop-blur-xl backdrop-saturate-150',
      !bordered && 'border-none',
      'flex px-6 py-3 dark:active:bg-slate-800 active:bg-stone-200 rounded-lg hover:-translate-y-px active:translate-y-px text-2xl dark:text-white/90 text-stone-800 whitespace-nowrap transition-transform duration-200',
      className,
    ),
  }

  if (href) {
    return (
      <motion.a
        key={theme}
        {...sharedProps}
        href={href}
        target="_blank"
        rel="noreferrer noopener"
      >
        {children}
      </motion.a>
    )
  }
  return (
    <motion.button key={theme} {...sharedProps} type="button">
      {children}
    </motion.button>
  )
}
