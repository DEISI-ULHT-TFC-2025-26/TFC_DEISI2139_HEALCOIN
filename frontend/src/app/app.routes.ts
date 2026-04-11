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
import { DonationList } from './pages/donation-list/donation-list';
import { FiscalDetail } from './pages/fiscal-detail/fiscal-detail';
import { InstitutionCampaignList } from './pages/institution-campaign-list/institution-campaign-list';
import { DonorProfile } from './pages/donor-profile/donor-profile';
import { InstitutionProfile } from './pages/institution-profile/institution-profile';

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
    path: '**',
    redirectTo: ''
  }
];
