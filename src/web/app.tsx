import { Route, Switch } from "wouter";
import Index from "./pages/index";
import UserPage from "./pages/user";
import { Provider } from "./components/provider";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";
import { ThemeProvider } from "./lib/theme";

function App() {
  return (
    <ThemeProvider>
      <Provider>
        <Switch>
          <Route path="/" component={Index} />
          <Route path="/:username" component={UserPage} />
        </Switch>
        {import.meta.env.DEV && <AgentFeedback />}
        {<RunableBadge />}
      </Provider>
    </ThemeProvider>
  );
}

export default App;
