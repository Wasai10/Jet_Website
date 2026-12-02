import React, { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Phone, Mail, Loader2, CheckCircle2, AlertCircle, Copy, Check } from 'lucide-react'
import { newsletterService } from '@/api/newsletter.service'

export default function Footer() {
    const [email, setEmail] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [feedback, setFeedback] = useState(null)
    const [copiedField, setCopiedField] = useState(null)
    const copyTimerRef = useRef(null)

    useEffect(() => {
        return () => {
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
        }
    }, [])

    const handleCopy = (value, field) => {
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(value).catch(() => {})
        }
        setCopiedField(field)
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
        copyTimerRef.current = setTimeout(() => {
            setCopiedField(null)
        }, 2000)
    }

    const handleSubscribe = async (e) => {
        e.preventDefault()
        const trimmed = email.trim()
        if (!trimmed) return

        setSubmitting(true)
        setFeedback(null)
        try {
            const res = await newsletterService.subscribe(trimmed)
            setEmail('')
            setFeedback({
                type: 'success',
                text: res?.message || 'Thank you for subscribing to our newsletter!',
            })
        } catch (err) {
            setFeedback({
                type: 'error',
                text: err instanceof Error ? err.message : 'Subscription failed. Please try again.',
            })
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <footer className="relative w-full bg-slate-50 dark:bg-[#00111F] text-foreground overflow-hidden border-t border-foreground/10 font-sans">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.06),transparent_50%)] pointer-events-none" />

            <div className="relative max-w-7xl mx-auto px-6 py-16 md:py-24">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-16">

                    {/* COLUMN 1: Logo, Mission Statement & Follow Us */}
                    <div className="flex flex-col space-y-6">
                        <div className="self-start p-2 bg-gray-100/90 hover:bg-gray-100 transition-colors duration-300 rounded-xl shadow-md">
                            <img
                                className="h-10 w-10 object-contain rounded-lg"
                                src="/jet-logo.jpeg"
                                alt="JET Ministries Logo"
                            />
                        </div>
                        <p className="text-foreground/90 text-[15px] leading-relaxed font-normal">
                            "A community of faith, hope, and love. Join us as we grow together in Christ."
                        </p>

                        {/* Follow Us Social Links */}
                        <div className="pt-1 space-y-3">
                            <h4 className="text-foreground font-bold text-sm uppercase tracking-wider">
                                Follow Us
                            </h4>
                            <div className="flex items-center gap-3">
                                <a
                                    href="https://youtube.com/@jetministriesinternational?si=0py5eJ59xgIVr_by"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label="Follow JET Ministries on YouTube"
                                    className="w-10 h-10 rounded-xl bg-foreground/5 hover:bg-[#3B82F6]/15 border border-foreground/15 hover:border-[#3B82F6]/40 flex items-center justify-center text-foreground/80 hover:text-[#3B82F6] transition-all duration-300 hover:scale-105"
                                >
                                    <svg
                                        className="w-5 h-5"
                                        viewBox="0 0 24 24"
                                        fill="currentColor"
                                        aria-hidden="true"
                                    >
                                        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                                    </svg>
                                </a>

                                <a
                                    href="https://www.tiktok.com/@jet_ministries?_r=1&_t=ZS-9Bsza9YDXRE"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label="Follow JET Ministries on TikTok"
                                    className="w-10 h-10 rounded-xl bg-foreground/5 hover:bg-[#3B82F6]/15 border border-foreground/15 hover:border-[#3B82F6]/40 flex items-center justify-center text-foreground/80 hover:text-[#3B82F6] transition-all duration-300 hover:scale-105"
                                >
                                    <svg
                                        className="w-4 h-4"
                                        viewBox="0 0 24 24"
                                        fill="currentColor"
                                        aria-hidden="true"
                                    >
                                        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                                    </svg>
                                </a>

                                <a
                                    href="https://www.facebook.com/profile.php?id=100056588895021"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label="Follow JET Ministries on Facebook"
                                    className="w-10 h-10 rounded-xl bg-foreground/5 hover:bg-[#3B82F6]/15 border border-foreground/15 hover:border-[#3B82F6]/40 flex items-center justify-center text-foreground/80 hover:text-[#3B82F6] transition-all duration-300 hover:scale-105"
                                >
                                    <svg
                                        className="w-5 h-5"
                                        viewBox="0 0 24 24"
                                        fill="currentColor"
                                        aria-hidden="true"
                                    >
                                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                                    </svg>
                                </a>
                            </div>
                        </div>
                    </div>

                    {/* COLUMN 2: Quick Links */}
                    <div className="flex flex-col space-y-6">
                        <h3 className="text-foreground font-bold text-lg tracking-wide relative pb-2 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-8 after:h-[2px] after:bg-[#3B82F6]">
                            Quick Links
                        </h3>
                        <ul className="flex flex-col space-y-4 text-sm pt-1">
                            <li>
                                <Link
                                    to="/about"
                                    className="inline-block text-foreground hover:text-[#3B82F6] transition-all duration-300 hover:translate-x-1.5 transform"
                                >
                                    About Us
                                </Link>
                            </li>
                            <li>
                                <Link
                                    to="/events"
                                    className="inline-block text-foreground hover:text-[#3B82F6] transition-all duration-300 hover:translate-x-1.5 transform"
                                >
                                    Ministry Events
                                </Link>
                            </li>
                            <li>
                                <Link
                                    to="/giving"
                                    className="inline-block text-foreground hover:text-[#3B82F6] transition-all duration-300 hover:translate-x-1.5 transform"
                                >
                                    Giving & Resources
                                </Link>
                            </li>
                            <li>
                                <Link
                                    to="/blog"
                                    className="inline-block text-foreground hover:text-[#3B82F6] transition-all duration-300 hover:translate-x-1.5 transform"
                                >
                                    Sermons & Blog
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* COLUMN 3: Contact Us */}
                    <div className="flex flex-col space-y-6">
                        <h3 className="text-foreground font-bold text-lg tracking-wide relative pb-2 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-8 after:h-[2px] after:bg-[#3B82F6]">
                            Contact Us
                        </h3>
                        <ul className="flex flex-col space-y-4 text-sm pt-1">
                            <li className="flex items-start space-x-3 text-foreground/90">
                                <MapPin className="w-5 h-5 text-foreground/70 shrink-0 mt-0.5" />
                                <span className="leading-relaxed">Nairobi, Kenya</span>
                            </li>
                            <li className="flex items-center justify-between gap-2 text-foreground/90">
                                <div className="flex items-center space-x-3 min-w-0">
                                    <Phone className={`w-5 h-5 shrink-0 transition-colors duration-300 ${copiedField === 'phone' ? 'text-emerald-400' : 'text-foreground/70'}`} />
                                    <a
                                        href="tel:+254143438896"
                                        onClick={() => handleCopy('+254 143 438896', 'phone')}
                                        className="hover:text-blue-400 hover:underline transition-colors duration-300 font-medium py-1"
                                    >
                                        +254 143 438896
                                    </a>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleCopy('+254 143 438896', 'phone')}
                                    aria-label="Copy phone number"
                                    title="Copy phone number"
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium shrink-0 transition-all duration-200 cursor-pointer ${
                                        copiedField === 'phone'
                                            ? 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400'
                                            : 'text-foreground/50 hover:text-blue-400 hover:bg-foreground/5'
                                    }`}
                                >
                                    {copiedField === 'phone' ? (
                                        <>
                                            <Check className="w-3.5 h-3.5" />
                                            <span>Copied!</span>
                                        </>
                                    ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                    )}
                                </button>
                            </li>
                            <li className="flex items-center justify-between gap-2 text-foreground/90">
                                <div className="flex items-center space-x-3 min-w-0">
                                    <Mail className={`w-5 h-5 shrink-0 transition-colors duration-300 ${copiedField === 'email' ? 'text-emerald-400' : 'text-foreground/70'}`} />
                                    <a
                                        href="mailto:jet.ministriesintl@gmail.com"
                                        onClick={() => handleCopy('jet.ministriesintl@gmail.com', 'email')}
                                        className="hover:text-blue-400 hover:underline transition-colors duration-300 font-medium py-1 break-all"
                                    >
                                        jet.ministriesintl@gmail.com
                                    </a>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleCopy('jet.ministriesintl@gmail.com', 'email')}
                                    aria-label="Copy email address"
                                    title="Copy email address"
                                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium shrink-0 transition-all duration-200 cursor-pointer ${
                                        copiedField === 'email'
                                            ? 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400'
                                            : 'text-foreground/50 hover:text-blue-400 hover:bg-foreground/5'
                                    }`}
                                >
                                    {copiedField === 'email' ? (
                                        <>
                                            <Check className="w-3.5 h-3.5" />
                                            <span>Copied!</span>
                                        </>
                                    ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                    )}
                                </button>
                            </li>
                        </ul>
                    </div>

                    {/* COLUMN 4: Newsletter */}
                    <div className="flex flex-col space-y-6">
                        <h3 className="text-foreground font-bold text-lg tracking-wide relative pb-2 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-8 after:h-[2px] after:bg-[#3B82F6]">
                            Newsletter
                        </h3>
                        <div className="flex flex-col space-y-4 pt-1">
                            <p className="text-foreground/80 text-sm leading-relaxed">
                                Stay updated with our newsletter
                            </p>
                            <form className="flex flex-col space-y-2.5" onSubmit={handleSubscribe}>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Your email address"
                                    disabled={submitting}
                                    className="w-full px-4 py-2.5 bg-foreground/5 border border-foreground/15 rounded-lg text-foreground text-sm placeholder:text-foreground/40 focus:outline-none focus:border-[#3B82F6] focus:ring-1 focus:ring-[#3B82F6] backdrop-blur-sm transition-all duration-300 disabled:opacity-60"
                                    required
                                />
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full py-2.5 px-4 bg-foreground/10 hover:bg-foreground/15 border border-foreground/20 hover:border-foreground/30 rounded-lg text-foreground font-medium text-sm transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(59,130,246,0.15)] active:scale-95 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>Subscribing...</span>
                                        </>
                                    ) : (
                                        <span>Subscribe</span>
                                    )}
                                </button>
                                {feedback && (
                                    <div
                                        role="status"
                                        className={`flex items-start gap-2 rounded-lg px-3 py-2 text-xs leading-snug ${
                                            feedback.type === 'success'
                                                ? 'bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400'
                                                : 'bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400'
                                        }`}
                                    >
                                        {feedback.type === 'success' ? (
                                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                        ) : (
                                            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                        )}
                                        <span>{feedback.text}</span>
                                    </div>
                                )}
                            </form>
                        </div>
                    </div>

                </div>

                <div className="mt-16 pt-8 border-t border-foreground/10 flex flex-col items-center justify-between">
                    <p className="text-center text-foreground/50 text-xs tracking-wider font-light">
                        © 2026 JET Ministries International. All rights reserved.
                    </p>
                </div>
            </div>
        </footer>
    )
}
