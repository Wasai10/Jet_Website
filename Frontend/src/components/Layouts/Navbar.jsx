import { Link, useLocation } from 'react-router-dom'
import { Button } from "@/components/ui/button"
import { useTheme } from "@/components/theme-provider"
import { Sun, Moon } from "lucide-react"

const navItems = [
    { name: 'Home', href: '/' },
    { name: 'About Us', href: '/about' },
    { name: 'Events', href: '/events' },
    { name: 'Giving & Resources', href: '/giving' },
    { name: 'Our Gallery', href: '/gallery' },
    { name: 'Blogs & Sermons', href: '/blog' },
]

export default function Navbar() {
    const { setTheme } = useTheme()
    const location = useLocation()

    return (
        <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur-md supports-[backdrop-filter]:bg-background/80 shadow-xs">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex h-14 sm:h-16 items-center justify-between">
                    {/* Logo */}
                    <div className="flex flex-shrink-0 items-center">
                        <Link to="/" className="flex items-center gap-2.5">
                            <img
                                className="h-9 sm:h-10 w-auto rounded-md shadow-xs transition-transform hover:scale-105 active:scale-95"
                                src="/jet-logo.jpeg"
                                alt="JET Ministries Logo"
                            />
                            <div className="flex flex-col text-left">
                                <span className="font-extrabold text-sm tracking-tight text-foreground leading-tight">
                                    JET Ministries
                                </span>
                                <span className="text-[10px] text-muted-foreground hidden xs:block font-medium leading-none">
                                    International
                                </span>
                            </div>
                        </Link>
                    </div>

                    {/* Centered Menu Items (Desktop) */}
                    <div className="hidden md:block absolute left-1/2 -translate-x-1/2">
                        <div className="flex items-center space-x-6 lg:space-x-8">
                            {navItems.map((item) => {
                                const isActive = location.pathname === item.href
                                return (
                                    <Link
                                        key={item.name}
                                        to={item.href}
                                        className={`text-sm font-medium transition-colors hover:text-primary ${
                                            isActive
                                                ? 'text-primary font-bold'
                                                : 'text-foreground/75'
                                        }`}
                                    >
                                        {item.name}
                                    </Link>
                                )
                            })}
                        </div>
                    </div>

                    {/* Right side: Theme Toggle & Contact Button */}
                    <div className="flex items-center space-x-2 sm:space-x-3">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                                const isDark = document.documentElement.classList.contains('dark')
                                setTheme(isDark ? 'light' : 'dark')
                            }}
                            aria-label="Toggle theme"
                            className="text-foreground/70 hover:text-foreground h-9 w-9 rounded-xl cursor-pointer"
                        >
                            <Sun className="h-[1.15rem] w-[1.15rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                            <Moon className="absolute h-[1.15rem] w-[1.15rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                        </Button>
                        
                        <Button size="sm" asChild className="hidden sm:inline-flex bg-primary text-primary-foreground hover:bg-primary/90 px-3.5 py-1.5 text-xs font-semibold rounded-xl shadow-xs">
                            <Link to="/about">Contact Us</Link>
                        </Button>
                    </div>
                </div>
            </div>
        </nav>
    )
}
