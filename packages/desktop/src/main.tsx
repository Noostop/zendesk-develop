import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createHashRouter, RouterProvider } from "react-router-dom";
import { AccountProvider } from "@/contexts/AccountContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { RootLayout } from "@/routes/RootLayout";
import { TicketDebugger } from "@/routes/TicketDebugger";
import { Accounts } from "@/routes/Accounts";
import { History } from "@/routes/History";
import "@/index.css";

const router = createHashRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
      { index: true, element: <TicketDebugger /> },
      { path: "accounts", element: <Accounts /> },
      { path: "history", element: <History /> },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <AccountProvider>
        <RouterProvider router={router} />
      </AccountProvider>
    </ThemeProvider>
  </StrictMode>,
);
