import React from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { store } from './app/store'
import App from './App'
import reportWebVitals from './reportWebVitals'
import { createBrowserRouter, createHashRouter, RouterProvider, Navigate } from "react-router-dom"
import { Editor } from './components/simulation/Editor'
import { TokenGame } from './components/simulation/TokenGame'
import './index.css'
import { routes as r } from './config/routes'
import { Reachability } from './components/analysis/reachability/Reachability'
import { BehavioralAnalysis } from './components/analysis/BehavioralAnalysis'
import { IncidenceMatrix } from './components/analysis/incidence_matrix/IncidenceMatrix'
import { Invariants } from './components/analysis/invariants/Invariants'
import { SiphonsTraps } from './components/analysis/siphons_traps/SiphonsTraps'
import { ReductionRules } from './components/analysis/ReductionRules'

const container = document.getElementById('root');
const root = createRoot(container);
const createRouter = process.env.PUBLIC_URL ? createHashRouter : createBrowserRouter
const router = createRouter([
    {
        path: '/',
        element: <Navigate to={r.dashboard.slug} replace />,
    },
    {
        path: r.dashboard.uri,
        element: <App />,
        children: [
            {
                path: r.simulation.children[0].slug,
                element: <Editor />,
            },
            {
                path: r.simulation.children[1].slug,
                element: <TokenGame />,
            },
            {
                path: r.analysis.children[0].slug,
                element: <Reachability />,
            },
            {
                path: r.analysis.children[1].slug,
                element: <BehavioralAnalysis property="Boundedness" />,
            },
            {
                path: r.analysis.children[2].slug,
                element: <BehavioralAnalysis property="Liveness" />,
            },
            {
                path: r.analysis.children[3].slug,
                element: <BehavioralAnalysis property="Reversibility" />,
            },
            {
                path: r.analysis.children[4].slug,
                element: <IncidenceMatrix />,
            },
            {
                path: r.analysis.children[5].slug,
                element: <Invariants />,
            },
            {
                path: r.analysis.children[6].slug,
                element: <Invariants placeInvariant />,
            },
            {
                path: r.analysis.children[7].slug,
                element: <SiphonsTraps />,
            },
            {
                path: r.analysis.children[8].slug,
                element: <BehavioralAnalysis property="Fairness" />,
            },
            {
                path: r.analysis.children[9].slug,
                element: <ReductionRules />,
            },
        ]
    }
])

root.render(
    <React.StrictMode>
        <Provider store={store}>
            <RouterProvider router={router} />
        </Provider>
    </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
