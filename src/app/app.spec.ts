import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { AppRoot } from "./app-root";

describe("AppRoot", () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppRoot],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it("should create the application shell", () => {
    const fixture = TestBed.createComponent(AppRoot);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it("should link to the final routines app from the main navigation", async () => {
    const fixture = TestBed.createComponent(AppRoot);
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const link = element.querySelector('nav a[href="/rutinas"]');
    expect(link?.textContent?.trim()).toBe("App final");
  });
});
