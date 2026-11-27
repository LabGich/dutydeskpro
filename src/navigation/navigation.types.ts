export type RootTabParamList = {
  Dashboard: undefined;
  Officers: undefined;
  Workplaces: undefined;
  Allocations: undefined;
  History: {
    rosterId?: number;
  } | undefined;
};