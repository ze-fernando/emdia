import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react-native";
import { Dimensions } from "react-native";
import { MobileTabBar } from "./MobileTabBar";

const baseDimensions = Dimensions.get.bind(Dimensions);

function mockFontScale(fontScale: number) {
  return jest.spyOn(Dimensions, "get").mockImplementation((dimension) => ({
    ...baseDimensions(dimension),
    fontScale,
  }));
}

const routeNames = [
  "Home",
  "Categories",
  "Create",
  "Responsibles",
  "Settings",
] as const;

async function renderMobileTabBar(defaultPrevented = false) {
  const routes = routeNames.map((name) => ({ key: `${name}-key`, name }));
  const descriptors = Object.fromEntries(
    routes.map((route) => [
      route.key,
      {
        options: {
          title: route.name,
          tabBarAccessibilityLabel:
            route.name === "Settings" ? "Configurações completas" : undefined,
          tabBarButtonTestID: `tab-${route.name.toLowerCase()}`,
          tabBarIcon: () => null,
        },
      },
    ])
  );
  const navigation = {
    emit: jest.fn(() => ({ defaultPrevented })),
    navigate: jest.fn(),
  };
  const props = {
    state: { index: 0, routes },
    descriptors,
    navigation,
    insets: { top: 0, right: 0, bottom: 0, left: 0 },
  } as unknown as BottomTabBarProps;

  const rendered = await render(<MobileTabBar {...props} />);
  return { ...rendered, navigation };
}

describe("MobileTabBar", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("uses concise labels and complete accessible names", async () => {
    await renderMobileTabBar();

    expect(screen.getByText("Pessoas")).toBeTruthy();
    expect(screen.getByText("Ajustes")).toBeTruthy();
    expect(
      screen.getByRole("tab", { name: "Configurações completas" })
    ).toBeTruthy();
  });

  it("navigates only when the tab press was not prevented", async () => {
    const first = await renderMobileTabBar();

    await fireEvent.press(screen.getByTestId("tab-categories"));
    expect(first.navigation.emit).toHaveBeenCalledWith({
      type: "tabPress",
      target: "Categories-key",
      canPreventDefault: true,
    });
    expect(first.navigation.navigate).toHaveBeenCalledWith(
      "Categories",
      undefined
    );
    await first.unmount();

    const prevented = await renderMobileTabBar(true);
    await fireEvent.press(screen.getByTestId("tab-categories"));
    expect(prevented.navigation.navigate).not.toHaveBeenCalled();
  });

  it("does not navigate again when the current tab is pressed", async () => {
    const { navigation } = await renderMobileTabBar();

    await fireEvent.press(screen.getByTestId("tab-home"));

    expect(navigation.emit).toHaveBeenCalledWith({
      type: "tabPress",
      target: "Home-key",
      canPreventDefault: true,
    });
    expect(navigation.navigate).not.toHaveBeenCalled();
  });

  it("renders the create button in the center of the bar", async () => {
    await renderMobileTabBar();

    const items = screen.getByTestId("mobile-tab-bar-items");
    const orderedIds = [
      "tab-home",
      "tab-categories",
      "tab-create",
      "tab-responsibles",
      "tab-settings",
    ];
    orderedIds.forEach((testID, index) => {
      expect(items.children[index]).toBe(within(items).getByTestId(testID));
    });
    expect(items.children).toHaveLength(orderedIds.length);
    expect(
      within(screen.getByTestId("tab-create")).getByTestId(
        "action-create-transaction"
      )
    ).toBeTruthy();
  });

  it("keeps the create item at grid width with large fonts", async () => {
    mockFontScale(1.5);
    await renderMobileTabBar();

    expect(screen.getByTestId("tab-create")).toHaveStyle({
      flexBasis: "33.333%",
    });
  });
});
