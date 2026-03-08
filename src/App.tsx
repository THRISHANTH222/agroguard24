import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppLayout from "./components/layout/AppLayout";
import Dashboard from "./pages/Dashboard";
import AgentsPage from "./pages/AgentsPage";
import TasksPage from "./pages/TasksPage";
import CropAdvisor from "./pages/CropAdvisor";
import DiseaseDetection from "./pages/DiseaseDetection";
import IrrigationPage from "./pages/IrrigationPage";
import MarketIntel from "./pages/MarketIntel";
import FarmRegister from "./pages/FarmRegister";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/agents" element={<AgentsPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/crops" element={<CropAdvisor />} />
            <Route path="/disease" element={<DiseaseDetection />} />
            <Route path="/irrigation" element={<IrrigationPage />} />
            <Route path="/market" element={<MarketIntel />} />
            <Route path="/register" element={<FarmRegister />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
