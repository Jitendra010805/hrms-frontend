'use client';

import { useState, useRef, useEffect } from "react";
import { useLazyQuery } from "@apollo/client/react";
import { ASK_COPILOT } from "../graphql/query/copilot";
import { ChatMessage } from "../lib/types/copilot";
import { Sparkles, X, Send, User, Bot, Loader2, MessageSquare } from "lucide-react";

export default function CopilotDrawer() {
	const [isOpen, setIsOpen] = useState(false);
	const [input, setInput] = useState("");
	const [messages, setMessages] = useState<ChatMessage[]>([
		{
			role: "assistant",
			content: "Hello! I am your **WorkFlow HR Copilot**.\n\nAsk me anything about your leaves, payroll, clock-in status, relocation onboarding, or recruitment pipeline! For example:\n- *'How many leave days do I have left?'*\n- *'Am I clocked in today?'*\n- *'Show my latest payslip status'*"
		}
	]);
	const [suggested, setSuggested] = useState<string[]>([
		"How many leave days do I have left?",
		"Am I clocked in today?",
		"Show my latest payslip status",
		"Show active job openings"
	]);

	const chatEndRef = useRef<HTMLDivElement>(null);

	const [askCopilotQuery, { loading }] = useLazyQuery<{
		askCopilot: {
			success: boolean;
			message: string;
			statusCode: number;
			data: {
				answer: string;
				suggestedPrompts: string[];
			};
		};
	}>(ASK_COPILOT, {
		fetchPolicy: "network-only"
	});

	// Scroll to bottom on new messages
	useEffect(() => {
		chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [messages, loading]);

	async function handleSendMessage(text: string) {
		if (!text.trim() || loading) return;

		// Add User message
		const userMsg: ChatMessage = { role: "user", content: text };
		setMessages(prev => [...prev, userMsg]);
		setInput("");

		try {
			// Convert current messages history to GraphQL input
			const historyInput = messages.map(m => ({
				role: m.role,
				content: m.content
			}));

			const { data } = await askCopilotQuery({
				variables: {
					request: {
						requestParam: {
							prompt: text,
							chatHistory: historyInput
						}
					}
				}
			});

			const response = data?.askCopilot;
			if (response?.success && response?.data) {
				const botMsg: ChatMessage = {
					role: "assistant",
					content: response.data.answer || "I couldn't fetch details for that request."
				};
				setMessages(prev => [...prev, botMsg]);
				if (response.data.suggestedPrompts && response.data.suggestedPrompts.length > 0) {
					setSuggested(response.data.suggestedPrompts);
				}
			} else {
				setMessages(prev => [...prev, {
					role: "assistant",
					content: "Sorry, I encountered an issue processing your query. Please try again."
				}]);
			}
		} catch (e) {
			setMessages(prev => [...prev, {
				role: "assistant",
				content: "Sorry, I couldn't reach the copilot assistant right now. Please check if the backend is running."
			}]);
		}
	}

	return (
		<>
			{/* Floating Bubble Button */}
			<button
				onClick={() => setIsOpen(true)}
				className={`fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-teal-500 to-orange-500 text-white shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-110 active:scale-95 group ${
					isOpen ? "scale-0 opacity-0 pointer-events-none" : "scale-100 opacity-100"
				}`}
			>
				<Sparkles className="h-6 w-6 animate-pulse group-hover:rotate-12 transition-transform" />
				<span className="absolute -top-1.5 -right-1.5 flex h-4 w-4">
					<span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
					<span className="relative inline-flex rounded-full h-4 w-4 bg-teal-500 border-2 border-white"></span>
				</span>
			</button>

			{/* Sliding Drawer Container */}
			<div
				className={`fixed inset-y-0 right-0 z-50 w-full sm:w-[420px] bg-background/95 border-l border-border shadow-2xl backdrop-blur-md flex flex-col transition-all duration-300 transform ${
					isOpen ? "translate-x-0" : "translate-x-full"
				}`}
			>
				{/* Header */}
				<div className="flex items-center justify-between p-4 border-b border-border bg-gradient-to-r from-teal-500/10 to-orange-500/10">
					<div className="flex items-center gap-2">
						<div className="h-8 w-8 rounded-full bg-gradient-to-tr from-teal-500 to-orange-500 flex items-center justify-center text-white">
							<Sparkles className="h-4 w-4" />
						</div>
						<div>
							<h3 className="text-sm font-bold text-foreground">WorkFlow Copilot</h3>
							<p className="text-[10px] text-teal-600 font-semibold uppercase tracking-wide">Live HR Assistant</p>
						</div>
					</div>
					<button
						onClick={() => setIsOpen(false)}
						className="rounded-lg p-1.5 hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
					>
						<X className="h-4 w-4" />
					</button>
				</div>

				{/* Messages Area */}
				<div className="flex-grow overflow-y-auto p-4 space-y-4 font-sans text-sm">
					{messages.map((msg, index) => {
						const isBot = msg.role === "assistant";
						return (
							<div key={index} className={`flex gap-2.5 ${isBot ? "" : "flex-row-reverse"}`}>
								{/* Avatar */}
								<div className={`h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0 ${
									isBot ? "bg-gradient-to-tr from-teal-500/10 to-orange-500/10 text-teal-600 border border-teal-500/20" : "bg-muted text-muted-foreground"
								}`}>
									{isBot ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
								</div>

								{/* Message Bubble */}
								<div className={`rounded-2xl px-3.5 py-2.5 max-w-[80%] whitespace-pre-wrap ${
									isBot
										? "bg-card border border-border/80 text-foreground"
										: "bg-gradient-to-tr from-teal-500 to-teal-600 text-white font-medium"
								}`}>
									{/* Basic bold text styling fallback */}
									{msg.content.split("\n").map((line, lIdx) => (
										<p key={lIdx} className={line ? "mb-1" : "mb-3"}>
											{line.split("**").map((part, pIdx) =>
												pIdx % 2 === 1 ? <strong key={pIdx} className={isBot ? "text-teal-600 font-bold" : "text-white font-extrabold"}>{part}</strong> : part
											)}
										</p>
									))}
								</div>
							</div>
						);
					})}

					{/* Loading typing bubble */}
					{loading && (
						<div className="flex gap-2.5">
							<div className="h-8 w-8 rounded-full bg-gradient-to-tr from-teal-500/10 to-orange-500/10 text-teal-600 border border-teal-500/20 flex items-center justify-center flex-shrink-0">
								<Loader2 className="h-4 w-4 animate-spin" />
							</div>
							<div className="rounded-2xl px-3.5 py-2.5 bg-card border border-border/80 text-muted-foreground italic flex items-center gap-1.5">
								<span>Copilot is checking database records...</span>
							</div>
						</div>
					)}
					<div ref={chatEndRef} />
				</div>

				{/* Suggestions Panel */}
				{suggested.length > 0 && (
					<div className="px-4 py-2 border-t border-border/40 bg-muted/20">
						<div className="flex flex-wrap gap-1.5">
							{suggested.map((s, idx) => (
								<button
									key={idx}
									onClick={() => handleSendMessage(s)}
									className="text-[10px] font-semibold text-teal-600 border border-teal-500/20 hover:border-teal-500/50 hover:bg-teal-500/5 bg-background rounded-full px-2.5 py-1 text-left transition-all max-w-full truncate"
								>
									{s}
								</button>
							))}
						</div>
					</div>
				)}

				{/* Input Bar */}
				<form
					onSubmit={(e) => {
						e.preventDefault();
						handleSendMessage(input);
					}}
					className="p-3 border-t border-border bg-card flex gap-2"
				>
					<input
						type="text"
						value={input}
						onChange={(e) => setInput(e.target.value)}
						placeholder="Ask about leaves, payroll, OKRs..."
						className="flex-grow rounded-xl border border-input bg-background px-3.5 py-2 text-xs text-foreground focus:ring-2 focus:ring-primary/20 focus:outline-none"
					/>
					<button
						type="submit"
						disabled={!input.trim() || loading}
						className="rounded-xl bg-orange-500 hover:bg-orange-600 disabled:bg-muted text-white p-2.5 shadow-sm transition-all"
					>
						<Send className="h-4 w-4" />
					</button>
				</form>
			</div>
		</>
	);
}
