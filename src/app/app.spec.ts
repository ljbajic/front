import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './services/authService';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the app header', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Recepti');
  });

  it('should show the profile editor to signed-in users and keep it open on save', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    TestBed.inject(AuthService).username.set('test-user');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.header-button')?.textContent).toContain('Edit Profile');

    compiled.querySelector<HTMLButtonElement>('.header-button')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="dialog"]')).not.toBeNull();
    expect(compiled.querySelector<HTMLInputElement>('#profile-username')?.readOnly).toBe(true);

    compiled.querySelector<HTMLButtonElement>('.save-button')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="dialog"]')).not.toBeNull();

    compiled.querySelector<HTMLButtonElement>('.cancel-button')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="dialog"]')).toBeNull();
  });

  it('should allow ingredient selection in the category request and keep it open on submit', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    TestBed.inject(AuthService).username.set('test-user');
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    compiled.querySelectorAll<HTMLButtonElement>('.header-button')[1].click();
    fixture.detectChanges();

    compiled.querySelector<HTMLButtonElement>('#ingredient-picker-button')?.click();
    fixture.detectChanges();
    const search = compiled.querySelector<HTMLInputElement>('#ingredient-search')!;
    search.value = 'olive';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    const option = compiled.querySelector<HTMLElement>('.ingredient-option');
    expect(option?.textContent).toContain('Extra-virgin olive oil');
    option?.querySelector<HTMLInputElement>('input')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('#ingredient-picker-button')?.textContent).toContain('1 selected');

    compiled.querySelector<HTMLButtonElement>('.save-button')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[aria-labelledby="category-title"]')).not.toBeNull();

    compiled.querySelector<HTMLButtonElement>('.cancel-button')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[aria-labelledby="category-title"]')).toBeNull();
  });
});
