import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UserRole } from '../../features/users/models/user.model';
import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  inject,
  Input,
  Output,
  EventEmitter,
  OnInit,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../modules/auth/auth.service';
import { UserService } from '../../core/services/user.service';

interface MenuItem {
  icon: string;
  label: string;
  children?: MenuItem[];
  isOpen?: boolean;
  link?: string;
}

@Component({
  selector: 'app-sidebar',
  imports: [CommonModule, MatIconModule, TranslateModule, RouterLink],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
  standalone: true,
})
export class SidebarComponent implements OnInit {
  @Input() isSidebarCollapsed = false;
  @Output() sidebarToggle = new EventEmitter<void>();

  private readonly destroyRef = inject(DestroyRef);
  public userRole: UserRole | null = null;
  public menuItems: MenuItem[] = [];

  private readonly adminMenuItems: MenuItem[] = [
    {
      icon: 'dashboard',
      label: 'Dashboard',
      isOpen: false,
      link: '/admin/dashboard',
    },
    {
      icon: 'monitor_heart',
      label: 'Clinica',
      isOpen: true,
      children: [
        { icon: 'schedule', label: 'Horários', link: '/admin/agenda' },
        { icon: 'badge', label: 'Funcionários', link: '/admin/employees-list' },
        { icon: 'event', label: 'Agenda', link: '/admin/schedule' },
      ],
    },
    {
      icon: 'group',
      label: 'Clientes',
      link: '/admin/clients-list',
    },
    {
      icon: 'description',
      label: 'Validação',
      link: '/admin/validation',
    },
    {
      icon: 'mark_chat_unread',
      label: 'Notificações',
    },
  ];

  private readonly employeeMenuItems: MenuItem[] = [
    { icon: 'dashboard', label: 'Minha agenda', link: '/employee/dashboard' },
    { icon: 'settings', label: 'Meu Perfil', link: '/user' },
  ];

  private readonly clientMenuItems: MenuItem[] = [
    {
      icon: 'settings',
      label: 'Meu Perfil',
      link: '/user',
    },
    {
      icon: 'event',
      label: 'Marcação de Consultas',
      link: '/client/appointments',
    },
    {
      icon: 'event',
      label: 'Minhas Consultas',
      link: '/client/history',
    },
  ];

  constructor(
    private readonly authService: AuthService,
    private readonly userService: UserService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.authService.profile$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((user) => {
        this.userRole = user?.role ?? null;
        this.menuItems =
          this.userRole === UserRole.Client
            ? this.clientMenuItems
            : this.userRole === UserRole.Employee
              ? this.employeeMenuItems
              : this.userRole === UserRole.Admin
                ? this.adminMenuItems
                : [];
      });
    this.userService
      .getUserProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => (this.menuItems = []) });
  }

  public toggleSidebar() {
    this.sidebarToggle.emit();
  }

  public toggleMenuItem(item: MenuItem) {
    if (!this.isSidebarCollapsed && item.children) {
      item.isOpen = !item.isOpen;
    }
  }

  public onLogout() {
    const confirmLogout = window.confirm('Tem a certeza que deseja sair?');
    if (confirmLogout) {
      this.authService.logout();
      this.router.navigate(['/auth/login']);
    }
  }
}
