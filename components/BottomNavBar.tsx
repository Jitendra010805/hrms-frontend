'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "../context/SessionContext";
import { 
	Home, Clock, Target, BookOpen, ClipboardList, 
	Users, PlaneTakeoff, Briefcase, BarChart3, Megaphone 
} from "lucide-react";

export default function BottomNavBar() {
	const { activeRole } = useSession();
	const pathname = usePathname();

	const links = {
		Employee: [
			{ name: "Home", path: "/", icon: Home },
			{ name: "Attendance", path: "/attendance", icon: Clock },
			{ name: "Performance", path: "/performance", icon: Target },
			{ name: "Training", path: "/engagement?tab=learning", icon: BookOpen },
			{ name: "Contributions", path: "/engagement?tab=contributions", icon: ClipboardList }
		],
		Manager: [
			{ name: "Home", path: "/", icon: Home },
			{ name: "Team", path: "/team", icon: Users },
			{ name: "Leave", path: "/leave", icon: PlaneTakeoff },
			{ name: "Performance", path: "/performance", icon: Target },
			{ name: "Training", path: "/engagement?tab=learning", icon: BookOpen }
		],
		HR: [
			{ name: "Home", path: "/", icon: Home },
			{ name: "Recruitment", path: "/recruitment", icon: Briefcase },
			{ name: "Analytics", path: "/analytics", icon: BarChart3 },
			{ name: "Training", path: "/engagement?tab=learning", icon: BookOpen },
			{ name: "Announcements", path: "/announcements", icon: Megaphone }
		],
		Admin: [
			{ name: "Home", path: "/", icon: Home },
			{ name: "Analytics", path: "/analytics", icon: BarChart3 },
			{ name: "Team", path: "/team", icon: Users },
			{ name: "Training", path: "/engagement?tab=learning", icon: BookOpen },
			{ name: "Announcements", path: "/announcements", icon: Megaphone }
		]
	};

	const activeLinks = links[activeRole] || links.Employee;

	return (
		<nav className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-lg rounded-2xl border border-white/20 dark:border-zinc-800 bg-white/70 dark:bg-black/70 backdrop-blur-xl shadow-lg p-2.5 flex justify-around items-center gap-1">
			{activeLinks.map((link) => {
				const Icon = link.icon;
				const isActive = pathname === link.path.split("?")[0];

				return (
					<Link
						key={link.name}
						href={link.path}
						className={`flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-all ${
							isActive 
								? "bg-teal-500/10 text-teal-600 dark:text-teal-400 font-bold" 
								: "text-muted-foreground hover:text-foreground hover:bg-muted/30"
						}`}
					>
						<Icon className="h-4.5 w-4.5" />
						<span className="text-[8.5px] uppercase tracking-wider font-semibold">{link.name}</span>
					</Link>
				);
			})}
		</nav>
	);
}
