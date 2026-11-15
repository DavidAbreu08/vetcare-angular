import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { EmployeeAgendaFacade } from './employee-agenda.facade';
@Component({ selector: 'app-control-panel', imports: [CommonModule], providers: [EmployeeAgendaFacade], templateUrl: './control-panel.component.html', styleUrl: './control-panel.component.scss' })
export class ControlPanelComponent implements OnInit {
  readonly agenda = inject(EmployeeAgendaFacade);
  ngOnInit(): void { this.agenda.load(); }
}
