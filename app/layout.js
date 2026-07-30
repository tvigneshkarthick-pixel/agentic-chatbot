export const metadata = {
  title: "Agentic Chatbot",
  description: "A simple agentic chatbot powered by Claude",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "sans-serif", background: "#f5f5f5" }}>
        {children}
      </body>
    </html>
  );
}