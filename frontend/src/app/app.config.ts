import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection, importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { apiPrefixInterceptor } from './auth/api-prefix.interceptor';
import { authInterceptor } from './auth/auth.interceptor';
import { LucideAngularModule, Eye, FileText, Search, Heart, ArrowRight, ArrowLeft, Calendar, CheckCircle, Plus, Wallet, Clock, X, CreditCard, CircleCheckBig, Menu, Info, ChevronDown, ExternalLink, Printer, LayoutDashboard, AlertCircle, Rocket, User, MapPin, Shield, XCircle, Pencil, Save, Link, Trash2 } from 'lucide-angular';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: false }),
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([apiPrefixInterceptor, authInterceptor])),
    importProvidersFrom(FormsModule),
    importProvidersFrom(LucideAngularModule.pick({ Eye, FileText, Search, Heart, ArrowRight, ArrowLeft, Calendar, CheckCircle, Plus, Wallet, Clock, X, CreditCard, CircleCheckBig, Menu, Info, ChevronDown, ExternalLink, Printer, LayoutDashboard, AlertCircle, Rocket, User, MapPin, Shield, XCircle, Pencil, Save, Link, Trash2 }))
  ]
};
