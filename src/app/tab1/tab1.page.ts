import { Component, OnInit, OnDestroy } from '@angular/core';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonItem,
  IonLabel,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonList,
  IonThumbnail,
  IonIcon,
  IonButton,
  AlertController
} from '@ionic/angular/standalone';

import { ExploreContainerComponent } from '../explore-container/explore-container.component';

import { addIcons } from 'ionicons';
import {
  timeOutline,
  calendar,
  notifications,
  notificationsOff,
  createOutline,
  alarmOutline
} from 'ionicons/icons';

import { RouterLink, Router, NavigationEnd } from '@angular/router';
import { AuthService } from '../services/auth';
import { onAuthStateChanged, User } from '@angular/fire/auth';
import { collection, getDocs, doc, setDoc, deleteDoc, Timestamp } from '@angular/fire/firestore';
import { CommonModule } from '@angular/common';
import { PushService } from '../services/service-push';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonItem,
    IonLabel,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardSubtitle,
    IonCardTitle,
    IonList,
    IonThumbnail,
    IonIcon,
    IonButton,
    RouterLink,
    ExploreContainerComponent,
    CommonModule
  ],
})
export class Tab1Page implements OnInit, OnDestroy {

  uid: string | null = null;
  lembretes: any[] = [];

  alarmeTocando: boolean = false;
  lembreteTocando: string | null = null;
  ultimoAlarmeTocado: string | null = null;

  audio = new Audio('assets/sounds/alarm.mp3');

  private intervalHandle: any;

  constructor(
    private authService: AuthService,
    private alertController: AlertController,
    private router: Router,
    private pushService: PushService
  ) {
    addIcons({
      timeOutline,
      calendar,
      notifications,
      notificationsOff,
      createOutline,
      alarmOutline,
    });

    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        if (event.urlAfterRedirects.includes('/tabs/tab1')) {
          this.buscarLembretes();
        }
      }
    });
  }

  async ngOnInit() {
    onAuthStateChanged(this.authService['auth'], async (user: User | null) => {
      if (user) {
        this.uid = user.uid;
        this.buscarLembretes();

        try {
          await this.pushService.initPush();
        } catch (err) {
          console.error('Erro iniciando push', err);
        }
      }
    });

    this.intervalHandle = setInterval(() => this.verificarAlarme(), 1000);
  }

  ionViewWillEnter() {
    this.buscarLembretes();
  }

  ngOnDestroy() {
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
    }
  }

  async buscarLembretes() {
    if (!this.uid) return;

    try {
      const ref = collection(this.authService['firestore'], 'users', this.uid, 'lembretes');
      const snap = await getDocs(ref);

      this.lembretes = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));

    } catch (err) {
      console.error('Erro ao buscar Lembretes:', err);
    }
  }

  getHorarios(lembrete: any): string {
    const horarios: string[] = [];

    if (Array.isArray(lembrete.medicamentos)) {
      for (const med of lembrete.medicamentos) {
        if (Array.isArray(med.horarios)) {
          for (const h of med.horarios) {
            if (h) horarios.push(h);
          }
        } else if (med.horario) {
          horarios.push(med.horario);
        }
      }
    }
    return horarios.join(' • ');
  }

  editar(lembrete: any) {
    this.router.navigate(['/editar-lembrete', this.uid, lembrete.id]);
  }

  async finalizar(lembrete: any) {
    const confirm = await this.alertController.create({
      header: 'Finalizar Lembrete',
      message: 'Deseja realmente finalizar este Lembrete?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Finalizar',
          handler: () => {
            this.pedirObservacao(lembrete);
          },
        },
      ],
    });
    await confirm.present();
  }

  private async pedirObservacao(lembrete: any) {
    const alert = await this.alertController.create({
      header: 'Observação (opcional)',
      inputs: [
        {
          name: 'obs',
          type: 'textarea',
          placeholder: 'Digite uma observação...'
        }
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'OK',
          handler: async (data) => {
            const observacao = data.obs ?? '';
            await this.moverParaHistorico(lembrete, observacao);
          }
        }
      ]
    });

    await alert.present();
  }

  private async moverParaHistorico(lembrete: any, observacao: string) {
    if (!this.uid) return;

    try {
      const historicoRef = doc(collection(this.authService['firestore'], 'users', this.uid, 'historico'));
      await setDoc(historicoRef, {
        ...lembrete,
        observacao,
        finalizadoEm: Timestamp.now()
      });

      const lembreteRef = doc(this.authService['firestore'], 'users', this.uid, 'lembretes', lembrete.id);
      await deleteDoc(lembreteRef);

      await this.buscarLembretes();

    } catch (err) {
      console.error('Erro ao mover para histórico:', err);
    }
  }

  desligarAlarme() {
    this.alarmeTocando = false;
    this.lembreteTocando = null;

    this.audio.pause();
    this.audio.currentTime = 0;
    this.audio.loop = false;
    
    console.log ("Alarme desligado")
  }

  verificarAlarme() {
    const agora = new Date();
    const horaAtual = agora.toTimeString().slice(0, 5);

    for (const lembrete of this.lembretes) {
      let encontrouHorario = false;

      if (Array.isArray(lembrete.medicamentos)) {
        for (const med of lembrete.medicamentos) {
          if (Array.isArray(med.horarios)) {
            for (const h of med.horarios) {
              if (!h) continue;

              const hhmm = h.slice(0, 5);

              if (hhmm === horaAtual) {
                encontrouHorario = true;
                break;
              }
            }
          }
          if (encontrouHorario) break;
        }
      }

      if (encontrouHorario && !this.alarmeTocando && this.ultimoAlarmeTocado !== lembrete.id) {
        this.ultimoAlarmeTocado = lembrete.id;

        this.alarmeTocando = true;
        this.lembreteTocando = lembrete.id;

        this.audio.currentTime = 0;
        this.audio.loop = true;
        this.audio.play();

        console.log(" Alarme tocando para:", lembrete.id);
        break;
      }
    }
  }
}
