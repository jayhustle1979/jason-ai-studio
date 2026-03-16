import { useHashLocation } from "wouter/use-hash-location";
import { Router, Route, Switch } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import StudioPage from "@/pages/StudioPage";
import GalleryPage from "@/pages/GalleryPage";
import ReferencesPage from "@/pages/ReferencesPage";
import Layout from "@/components/Layout";

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router hook={useHashLocation}>
        <Layout>
          <Switch>
            <Route path="/" component={StudioPage} />
            <Route path="/gallery" component={GalleryPage} />
            <Route path="/references" component={ReferencesPage} />
          </Switch>
        </Layout>
      </Router>
      <Toaster />
    </QueryClientProvider>
  );
}
