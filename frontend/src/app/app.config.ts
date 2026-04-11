import { ApplicationConfig, provideBrowserGlobalErrorListeners, importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './auth/auth.interceptor';
import { LucideAngularModule, FileText, Search, Heart, ArrowRight, ArrowLeft, Calendar, CheckCircle, Plus, Wallet, Clock, X, CreditCard, CircleCheckBig, Menu, Info, ChevronDown, ExternalLink, Printer, LayoutDashboard, AlertCircle, Rocket, User, MapPin, Shield, XCircle } from 'lucide-angular';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    importProvidersFrom(LucideAngularModule.pick({ FileText, Search, Heart, ArrowRight, ArrowLeft, Calendar, CheckCircle, Plus, Wallet, Clock, X, CreditCard, CircleCheckBig, Menu, Info, ChevronDown, ExternalLink, Printer, LayoutDashboard, AlertCircle, Rocket, User, MapPin, Shield, XCircle }))
  ]
};
