import { AsyncPipe, CommonModule, registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { LOCALE_ID, NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { NgxEditorModule } from 'ngx-editor';
import { AuthGuard } from './auth/guard/auth.guard';
import { AuthInterceptor } from './auth/interceptor/auth.interceptor';
import { LoginComponent } from './auth/login/login.component';
import { RegisterComponent } from './auth/register/register.component';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { SocialNetworkComponent } from './pages/social-network/social-network.component';
import { UnauthorizedComponent } from './pages/unauthorized/unauthorized.component';
import { FooterComponent } from './shared/footer/footer.component';
import { NavbarComponent } from './shared/navbar/navbar.component';
import { HomeComponent } from './pages/home/home.component';
import { HowItWorksComponent } from './pages/how-it-works/how-it-works.component';
import { AboutComponent } from './pages/about/about.component';
import { HelpComponent } from './pages/help/help.component';
import { ContactComponent } from './pages/contact/contact.component';
import { CommonLayoutComponent } from './layout/common-layout/common-layout.component';
import { DashboardLayoutComponent } from './layout/dashboard-layout/dashboard-layout.component';
import { RegisterOptionsComponent } from './auth/register-options/register-options.component';
import { RegisterSchoolComponent } from './auth/register-school/register-school.component';
import { RegisterTeacherComponent } from './auth/register-teacher/register-teacher.component';
import { RegisterTherapistComponent } from './auth/register-therapist/register-therapist.component';
import { ProfileComponent } from './pages/profile/profile.component';
import { ProfileSummaryCardComponent } from './pages/profile/components/profile-summary-card/profile-summary-card.component';
import { ProfileEditFormComponent } from './pages/profile/components/profile-edit-form/profile-edit-form.component';
import { AnamnesisComponent } from './pages/anamnesis/anamnesis.component';
import { ChildSelectorComponent } from './pages/anamnesis/components/child-selector/child-selector.component';
import { AnamnesisEmptyStateComponent } from './pages/anamnesis/components/anamnesis-empty-state/anamnesis-empty-state.component';
import { AnamnesisSectionShellComponent } from './pages/anamnesis/components/anamnesis-section-shell/anamnesis-section-shell.component';
import { BirthSectionComponent } from './pages/anamnesis/components/birth-section/birth-section.component';
import { MotorDevelopmentSectionComponent } from './pages/anamnesis/components/motor-development-section/motor-development-section.component';
import { LanguageCommunicationSectionComponent } from './pages/anamnesis/components/language-communication-section/language-communication-section.component';
import { HealthSectionComponent } from './pages/anamnesis/components/health-section/health-section.component';
import { BehaviorSectionComponent } from './pages/anamnesis/components/behavior-section/behavior-section.component';
import { RoutineSectionComponent } from './pages/anamnesis/components/routine-section/routine-section.component';
import { GeneralNotesSectionComponent } from './pages/anamnesis/components/general-notes-section/general-notes-section.component';
import { ChildProfileComponent } from './pages/child-profile/child-profile.component';
import { ChildAccessCodeFormComponent } from './pages/child-profile/components/child-access-code-form/child-access-code-form.component';
import { ChildListComponent } from './pages/child-profile/components/child-list/child-list.component';
import { ChildProfileCardComponent } from './pages/child-profile/components/child-card/child-card.component';
import { ChildDetailsPanelComponent } from './pages/child-profile/components/child-details-panel/child-details-panel.component';
import { ChildFormPreviewComponent } from './pages/child-profile/components/child-form-preview/child-form-preview.component';
import { ChildProfileFormModalComponent } from './pages/child-profile/components/child-profile-form-modal/child-profile-form-modal.component';
import { ReportsChildComponent } from './pages/reports-child/reports-child.component';
import { ReportsChildSelectorComponent } from './pages/reports-child/components/reports-child-selector/reports-child-selector.component';
import { ReportsChildListComponent } from './pages/reports-child/components/reports-child-list/reports-child-list.component';
import { ReportsChildFormComponent } from './pages/reports-child/components/reports-child-form/reports-child-form.component';
import { ReportsChildEmptyStateComponent } from './pages/reports-child/components/reports-child-empty-state/reports-child-empty-state.component';
import { ReportsChildToolbarComponent } from './pages/reports-child/components/reports-child-toolbar/reports-child-toolbar.component';
import { ReportsChildSummaryComponent } from './pages/reports-child/components/reports-child-summary/reports-child-summary.component';
import { ReportDetailsDialogComponent } from './pages/reports-child/components/report-details-dialog/report-details-dialog.component';
import { ReportValidationDialogComponent } from './pages/reports-child/components/report-validation-dialog/report-validation-dialog.component';
import { LinkSchoolComponent } from './auth/link-school/link-school.component';
import { LinkProfessionalComponent } from './auth/link-professional/link-professional.component';
import { LinkTherapistComponent } from './auth/link-therapist/link-therapist.component';
import { LinkClinicComponent } from './auth/link-clinic/link-clinic.component';
import { DashboradComponent } from './pages/dashborad/dashborad.component';
import { FamilyDashboardComponent } from './pages/dashborad/components/family-dashboard/family-dashboard.component';
import { AdminDashboardComponent } from './pages/dashborad/components/admin-dashboard/admin-dashboard.component';
import { TherapistDashboardComponent } from './pages/dashborad/components/therapist-dashboard/therapist-dashboard.component';
import { ProfessionalDashboardComponent } from './pages/dashborad/components/professional-dashboard/professional-dashboard.component';
import { InstitutionDashboardComponent } from './pages/dashborad/components/institution-dashboard/institution-dashboard.component';
import { RoleDashboardShellComponent } from './pages/dashborad/components/role-dashboard-shell/role-dashboard-shell.component';
import { MessagesComponent } from './pages/messages/messages.component';
import { SettingsComponent } from './pages/settings/settings.component';
import { ChildConnectionsComponent } from './pages/settings/child-connections.component';
import { AccessHistoryComponent } from './pages/access-history/access-history.component';
import { PageSkeletonComponent } from './shared/page-skeleton/page-skeleton.component';

registerLocaleData(localePt);

@NgModule({
  declarations: [
    AppComponent,
    NavbarComponent,
    FooterComponent,
    UnauthorizedComponent,
    SocialNetworkComponent,
    LoginComponent,
    RegisterComponent,
    RegisterOptionsComponent,
    RegisterSchoolComponent,
    RegisterTeacherComponent,
    RegisterTherapistComponent,
    ProfileComponent,
    ProfileSummaryCardComponent,
    ProfileEditFormComponent,
    HomeComponent,
    HowItWorksComponent,
    AboutComponent,
    HelpComponent,
    ContactComponent,
    AnamnesisComponent,
    ChildSelectorComponent,
    AnamnesisEmptyStateComponent,
    AnamnesisSectionShellComponent,
    BirthSectionComponent,
    MotorDevelopmentSectionComponent,
    LanguageCommunicationSectionComponent,
    HealthSectionComponent,
    BehaviorSectionComponent,
    RoutineSectionComponent,
    GeneralNotesSectionComponent,
    CommonLayoutComponent,
    DashboardLayoutComponent,
    ChildProfileComponent,
    ChildAccessCodeFormComponent,
    ChildListComponent,
    ChildProfileCardComponent,
    ChildDetailsPanelComponent,
    ChildFormPreviewComponent,
    ChildProfileFormModalComponent,
    ReportsChildComponent,
    ReportsChildSelectorComponent,
    ReportsChildListComponent,
    ReportsChildFormComponent,
    ReportsChildEmptyStateComponent,
    ReportsChildToolbarComponent,
    ReportsChildSummaryComponent,
    ReportDetailsDialogComponent,
    ReportValidationDialogComponent,
    LinkSchoolComponent,
    LinkClinicComponent,
    LinkProfessionalComponent,
    LinkTherapistComponent,
    DashboradComponent,
    FamilyDashboardComponent,
    AdminDashboardComponent,
    TherapistDashboardComponent,
    ProfessionalDashboardComponent,
    InstitutionDashboardComponent,
    RoleDashboardShellComponent,
    MessagesComponent,
    SettingsComponent,
    AccessHistoryComponent,
    PageSkeletonComponent,
  ],
  imports: [
    ChildConnectionsComponent,
    BrowserModule,
    BrowserAnimationsModule,
    AppRoutingModule,
    HttpClientModule,
    NgxEditorModule,
    FormsModule,
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    DialogModule,
    ButtonModule,
    AsyncPipe,
  ],
  providers: [
    AuthGuard,
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
    { provide: LOCALE_ID, useValue: 'pt-BR' },
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
