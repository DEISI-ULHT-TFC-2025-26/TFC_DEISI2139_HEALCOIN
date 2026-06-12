import { Routes } from '@angular/router';
import { publicOnlyGuard, roleGuard } from './auth/auth.guards';
import { LandingPageComponent } from './pages/landing-page/landing-page';
import { Login } from './pages/login/login';
import { DonorSignup } from './pages/donor-signup/donor-signup';
import { DonorDashboard } from './pages/donor-dashboard/donor-dashboard';
import { InstitutionDashboard } from './pages/institution-dashboard/institution-dashboard';
import { FiscalList } from './pages/fiscal-list/fiscal-list';
import { DepositList } from './pages/deposit-list/deposit-list';
import { CampaignList } from './pages/campaign-list/campaign-list';
import { CampaignFormPage } from './pages/campaign-form/campaign-form-page';
import { DonationList } from './pages/donation-list/donation-list';
import { FiscalDetail } from './pages/fiscal-detail/fiscal-detail';
import { InstitutionCampaignList } from './pages/institution-campaign-list/institution-campaign-list';
import { DonorProfile } from './pages/donor-profile/donor-profile';
import { InstitutionProfile } from './pages/institution-profile/institution-profile';
import { AdminLoginComponent } from './pages/admin-login/admin-login';
import { AdminLayoutComponent } from './layouts/admin-layout/admin-layout';
import { AdminDashboardComponent } from './pages/admin/dashboard/admin-dashboard';
import { AdminDepositsComponent } from './pages/admin/deposits/admin-deposits';
import { AdminCampaignsComponent } from './pages/admin/campaigns/admin-campaigns';
import { AdminDonorsComponent } from './pages/admin/users/admin-donors';
import { AdminInstitutionsComponent } from './pages/admin/users/admin-institutions';
import { AdminInstitutionCreateComponent } from './pages/admin/users/admin-institution-create';
import { CampaignDetail } from './pages/campaign-detail/campaign-detail';

export const routes: Routes = [
  {
    // The empty string '' represents the root URL (e.g., http://localhost:4200/)
    path: '',
    component: LandingPageComponent
  },
  {
    path: 'login',
    canActivate: [publicOnlyGuard],
    component: Login
  },
  {
    path: 'admin/login',
    canActivate: [publicOnlyGuard],
    component: AdminLoginComponent
  },
  {
    path: 'admin',
    canActivate: [roleGuard('admin')],
    component: AdminLayoutComponent,
    children: [
      {
        path: '',
        component: AdminDashboardComponent
      },
      {
        path: 'deposits',
        component: AdminDepositsComponent
      },
      {
        path: 'campaigns',
        component: AdminCampaignsComponent
      },
      {
        path: 'donors',
        component: AdminDonorsComponent
      },
      {
        path: 'institutions',
        component: AdminInstitutionsComponent
      },
      {
        path: 'institutions/create',
        component: AdminInstitutionCreateComponent
      }
    ]
  },
  {
    path: 'donor-signup',
    canActivate: [publicOnlyGuard],
    component: DonorSignup
  },
  {
    path: 'dashboard',
    redirectTo: 'donor-dashboard',
    pathMatch: 'full'
  },
  {
    path: 'donor-dashboard',
    canActivate: [roleGuard('donor')],
    component: DonorDashboard
  },
  {
    path: 'deposit-list',
    canActivate: [roleGuard('donor')],
    component: DepositList
  },
  {
    path: 'fiscal-list',
    canActivate: [roleGuard('donor')],
    component: FiscalList
  },
  {
    path: 'fiscal-detail/:id',
    canActivate: [roleGuard('donor')],
    component: FiscalDetail
  },
  {
    path: 'campaign-list',
    canActivate: [roleGuard('donor')],
    component: CampaignList
  },
  {
    path: 'donation-list',
    canActivate: [roleGuard('donor')],
    component: DonationList
  },
  {
    path: 'institution-dashboard',
    canActivate: [roleGuard('institution')],
    component: InstitutionDashboard
  },
  {
    path: 'institution-campaigns',
    canActivate: [roleGuard('institution')],
    component: InstitutionCampaignList
  },
  {
    path: 'donor-profile',
    canActivate: [roleGuard('donor')],
    component: DonorProfile
  },
  {
    path: 'institution-profile',
    canActivate: [roleGuard('institution')],
    component: InstitutionProfile
  },
  {
    path: 'campaigns/create',
    canActivate: [roleGuard('institution')],
    component: CampaignFormPage
  },
  {
    path: 'campaigns/edit/:id',
    canActivate: [roleGuard('institution')],
    component: CampaignFormPage
  },
  {
    // Public campaign detail page — no auth required
    path: 'campaigns/:id',
    component: CampaignDetail
  },
  {
    path: '**',
    redirectTo: ''
  }
];
