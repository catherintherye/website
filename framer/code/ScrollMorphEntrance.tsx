import { forwardRef, type ComponentType, useCallback, useEffect, useRef } from "react"
import { useIsStaticRenderer } from "framer"
import { motion, useMotionValue, useTransform } from "framer-motion"

export function ScrollMorphEntrance(Component): ComponentType {
    return forwardRef(function ScrollMorphEntranceOverride(props: any, forwardedRef) {
        const localRef = useRef<HTMLElement | null>(null)
        const isStatic = useIsStaticRenderer()
        const progress = useMotionValue(0)

        const setRefs = useCallback(
            (node: HTMLElement | null) => {
                localRef.current = node
                if (typeof forwardedRef === "function") {
                    forwardedRef(node)
                } else if (forwardedRef && typeof forwardedRef === "object") {
                    ;(forwardedRef as any).current = node
                }
            },
            [forwardedRef]
        )

        useEffect(() => {
            if (isStatic) return
            if (typeof window === "undefined") return

            let frame = 0
            let lastTime = 0
            let smoothedValue = progress.get()
            let reducedMotion = false

            const mediaQuery =
                typeof window.matchMedia === "function"
                    ? window.matchMedia("(prefers-reduced-motion: reduce)")
                    : null

            const syncReducedMotion = () => {
                reducedMotion = Boolean(mediaQuery?.matches)
            }
            syncReducedMotion()

            if (mediaQuery) {
                if (typeof mediaQuery.addEventListener === "function") {
                    mediaQuery.addEventListener("change", syncReducedMotion)
                } else if (typeof mediaQuery.addListener === "function") {
                    mediaQuery.addListener(syncReducedMotion)
                }
            }

            const update = (time: number) => {
                const node = localRef.current
                if (!node) {
                    frame = window.requestAnimationFrame(update)
                    return
                }

                const section = node.closest("[data-morph-section]") || node.parentElement
                if (!section) {
                    frame = window.requestAnimationFrame(update)
                    return
                }

                const rect = section.getBoundingClientRect()
                const viewportHeight = window.innerHeight || 1
                const travelled = Math.max(0, -rect.top)
                const scrollDistance = Math.max(1, rect.height - viewportHeight)
                const targetValue = Math.min(1, Math.max(0, travelled / scrollDistance))

                if (reducedMotion) {
                    smoothedValue = targetValue
                    progress.set(targetValue)
                    frame = window.requestAnimationFrame(update)
                    return
                }

                const deltaSeconds = lastTime > 0 ? Math.min(0.064, (time - lastTime) / 1000) : 1 / 60
                lastTime = time

                // Gentle ease-out style follow: slower and smoother, still responsive.
                const followStrength = 9
                const lerpFactor = 1 - Math.exp(-followStrength * deltaSeconds)
                smoothedValue += (targetValue - smoothedValue) * lerpFactor

                // Remove tiny noise from micro scroll/layout fluctuations.
                if (Math.abs(targetValue - smoothedValue) < 0.0009) {
                    smoothedValue = targetValue
                }

                // Additional soft response curve to reduce perceived jitter near threshold changes.
                const easedValue = 1 - Math.pow(1 - smoothedValue, 1.2)

                progress.set(easedValue)
                frame = window.requestAnimationFrame(update)
            }

            frame = window.requestAnimationFrame(update)

            return () => {
                if (mediaQuery) {
                    if (typeof mediaQuery.removeEventListener === "function") {
                        mediaQuery.removeEventListener("change", syncReducedMotion)
                    } else if (typeof mediaQuery.removeListener === "function") {
                        mediaQuery.removeListener(syncReducedMotion)
                    }
                }
                if (typeof window !== "undefined") {
                    window.cancelAnimationFrame(frame)
                }
            }
        }, [isStatic, progress])

        const overlayOpacity = useTransform(progress, (value) => {
            const blendStart = 0.94
            if (value <= blendStart) return 1
            const t = Math.min(1, Math.max(0, (value - blendStart) / (1 - blendStart)))
            const eased = 1 - Math.pow(1 - t, 3)
            return 1 - eased
        })

        const arrowOpacity = useTransform(progress, [0, 0.025, 1], [1, 0, 0])

        const circleSize = useTransform(progress, [0, 0.15, 1], ["60px", "150px", "150px"])
        const circleOpacity = useTransform(progress, [0, 0.38, 0.52, 1], [1, 1, 0, 0])

        const triangleOpacity = useTransform(progress, [0, 0.38, 0.52, 0.64, 1], [0, 0, 1, 0, 0])

        const squareOpacity = useTransform(progress, [0, 0.52, 0.64, 1], [0, 0, 1, 1])
        const squareColor = useTransform(progress, [0, 0.64, 0.72, 1], ["#000000", "#000000", "#1800F3", "#1800F3"])

        const squareSize = useTransform(
            progress,
            [0, 0.72, 0.78, 0.84, 0.9, 0.95, 1],
            ["150px", "150px", "350px", "550px", "900px", "180vmax", "260vmax"]
        )

        const squareRotate = useTransform(progress, [0, 0.72, 0.8, 0.88, 1], [0, 0, 45, 20, 0])

        const quoteOpacity = useTransform(progress, [0, 0.24, 0.32, 0.56, 0.64, 1], [0, 0, 1, 1, 0, 0])
        const quoteY = useTransform(progress, [0, 0.24, 0.32, 0.56, 0.64, 1], [121, 121, 111, 111, 119, 119])

        const authorOpacity = useTransform(progress, [0, 0.44, 0.52, 0.56, 0.64, 1], [0, 0, 1, 1, 0, 0])
        const authorY = useTransform(progress, [0, 0.44, 0.52, 0.56, 0.64, 1], [159, 159, 149, 149, 157, 157])

        return (
            <>
                <Component
                    {...props}
                    ref={setRefs}
                    style={{
                        ...props.style,
                        opacity: 0,
                        pointerEvents: "none",
                    }}
                />
                <motion.div
                    style={{
                        position: "fixed",
                        inset: 0,
                        zIndex: 9,
                        pointerEvents: "none",
                        opacity: overlayOpacity,
                        backgroundColor: "#FFFFFF",
                    }}
                >
                    <motion.div
                        aria-hidden="true"
                        style={{
                            position: "absolute",
                            left: "50%",
                            top: "calc(50% + 70px)",
                            x: "-50%",
                            width: 67,
                            height: 74,
                            opacity: arrowOpacity,
                            pointerEvents: "none",
                        }}
                    >
                        <motion.img
                            src="https://framerusercontent.com/images/Z6t1LNqkTqXhjU0UrlxKlFvBz8.png?width=88&height=98&kb=1"
                            alt=""
                            width={67}
                            height={74}
                            animate={{ y: [0, 8, 0] }}
                            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                            style={{ display: "block", objectFit: "fill" }}
                        />
                    </motion.div>
                    <motion.div
                        style={{
                            position: "absolute",
                            left: "50%",
                            top: "50%",
                            x: "-50%",
                            y: "-50%",
                            width: circleSize,
                            height: circleSize,
                            borderRadius: "50%",
                            backgroundColor: "#000000",
                            opacity: circleOpacity,
                            pointerEvents: "none",
                            transformOrigin: "center center",
                            willChange: "width, height, opacity",
                        }}
                    />
                    <motion.div
                        style={{
                            position: "absolute",
                            left: "50%",
                            top: "50%",
                            x: "-50%",
                            y: "-50%",
                            width: 150,
                            height: 150,
                            backgroundColor: "#000000",
                            clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)",
                            WebkitClipPath: "polygon(50% 0%, 100% 100%, 0% 100%)",
                            opacity: triangleOpacity,
                            pointerEvents: "none",
                            transformOrigin: "center center",
                            willChange: "opacity",
                        }}
                    />
                    <motion.div
                        style={{
                            position: "absolute",
                            left: "50%",
                            top: "50%",
                            x: "-50%",
                            y: "-50%",
                            width: squareSize,
                            height: squareSize,
                            backgroundColor: squareColor,
                            opacity: squareOpacity,
                            rotate: squareRotate,
                            pointerEvents: "none",
                            transformOrigin: "center center",
                            willChange: "width, height, transform, opacity, background-color",
                        }}
                    />
                    <motion.div
                        style={{
                            position: "absolute",
                            left: "50%",
                            top: "50%",
                            x: "-50%",
                            y: quoteY,
                            color: "#000000",
                            opacity: quoteOpacity,
                            whiteSpace: "nowrap",
                            pointerEvents: "none",
                            fontFamily: '"Roboto Mono", "Courier New", monospace',
                            fontSize: "20px",
                            fontWeight: 400,
                            textTransform: "uppercase",
                            lineHeight: 1.2,
                            letterSpacing: "0em",
                            textAlign: "center",
                            willChange: "opacity, transform",
                        }}
                    >
                        EVERYTHING STARTS FROM A DOT
                    </motion.div>
                    <motion.div
                        style={{
                            position: "absolute",
                            left: "50%",
                            top: "50%",
                            x: "-50%",
                            y: authorY,
                            color: "#000000",
                            opacity: authorOpacity,
                            whiteSpace: "nowrap",
                            pointerEvents: "none",
                            fontFamily: '"Roboto Mono", "Courier New", monospace',
                            fontSize: "20px",
                            fontWeight: 400,
                            lineHeight: 1.2,
                            letterSpacing: "0em",
                            textAlign: "center",
                            willChange: "opacity, transform",
                        }}
                    >
                        — Wassily Kandinsky
                    </motion.div>
                </motion.div>
            </>
        )
    })
}
