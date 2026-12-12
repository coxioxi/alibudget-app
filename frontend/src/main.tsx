import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {RouterProvider} from "react-router-dom";
import {router} from "./Router.tsx";
import { AuthContextProvider } from "./context/AuthContext.tsx";
import { ThemeProvider } from "./theme/ThemeContext.tsx";
import './index.css'

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <AuthContextProvider>
            <ThemeProvider>
                <RouterProvider router={router} />
            </ThemeProvider>
        </AuthContextProvider>
    </StrictMode>,
)