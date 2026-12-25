import { act, fireEvent, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { Combobox } from "./Combobox";
import { IndependentExitsFigure } from "./IndependentExitsFigure";
import { Logo } from "./Logo";
import { PageActions } from "./PageActions";
import { Tabs } from "./Tabs";
import { TextPage } from "./TextPage";

describe("Tabs", () => {
  it("switches by click and arrow keys, keeping closed tabs in the page", () => {
    render(
      <Tabs
        label="Görünüm"
        tabs={[
          { id: "a", label: "Bir", content: "ilk" },
          { id: "b", label: "İki", content: "ikinci" },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "İki" }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("ikinci");
    fireEvent.keyDown(screen.getByRole("tab", { name: "İki" }), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Bir" })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("tab", { name: "Bir" }), { key: "a" });
    expect(screen.getByText("ikinci")).toBeInTheDocument();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("ilk");
  });
});

describe("PageActions", () => {
  afterEach(() => vi.unstubAllGlobals());
  const clickShare = () =>
    act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Paylaş" }));
    });

  it("copies the address on a computer", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    render(<PageActions title="Mesudiye" />);
    await clickShare();
    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(screen.getByRole("status")).toHaveTextContent("Bağlantı kopyalandı");
  });

  it("opens the share sheet on a phone", async () => {
    const share = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { share });
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    render(<PageActions title="Mesudiye" />);
    await clickShare();
    expect(share).toHaveBeenCalledWith({ title: "Mesudiye", url: window.location.href });
  });

  it("says what to do when copying is not allowed, and prints", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: () => Promise.reject(new Error()) } });
    const print = vi.spyOn(window, "print").mockImplementation(() => undefined);
    render(<PageActions title="Mesudiye" />);
    await clickShare();
    expect(screen.getByRole("status")).toHaveTextContent("adres çubuğundan");
    fireEvent.click(screen.getByRole("button", { name: "Yazdır" }));
    expect(print).toHaveBeenCalled();
  });
});

it("renders the shared static pieces", () => {
  render(
    <TextPage title="Başlık" lead="Giriş">
      <Logo />
      <IndependentExitsFigure />
    </TextPage>,
  );
  expect(screen.getByRole("heading", { name: "Başlık" })).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "TAYERS" })).toBeInTheDocument();
  expect(screen.getAllByRole("img")).toHaveLength(3);
});

it("searches what was typed before the page was ready", async () => {
  const onInput = vi.fn();
  const element = (
    <Combobox
      label="Ara"
      placeholder=""
      value=""
      suggesting={false}
      items={[]}
      itemKey={String}
      renderItem={String}
      emptyText={null}
      onInput={onInput}
      onPick={vi.fn()}
      onClear={vi.fn()}
      onDismiss={vi.fn()}
    />
  );
  const container = document.createElement("div");
  document.body.append(container);
  container.innerHTML = renderToString(element);
  container.querySelector("input")!.value = "mesudiye";
  await act(async () => void hydrateRoot(container, element));
  expect(onInput).toHaveBeenCalledWith("mesudiye");
});
