import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common'; // Importante para recursos básicos
import { FormsModule } from '@angular/forms'; // OBRIGATÓRIO para usar [(ngModel)]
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
  IonInput,
  IonButton,
  IonSelect,
  IonSelectOption,
  IonCheckbox,
  AlertController
} from '@ionic/angular/standalone';
import { AuthService } from '../services/auth';
import { doc, setDoc, collection, Timestamp } from '@angular/fire/firestore';
import { onAuthStateChanged, User } from '@angular/fire/auth';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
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
    IonInput,
    IonButton,
    IonSelect,
    IonSelectOption,
    IonCheckbox,
  ],
})
export class Tab2Page implements OnInit {

  uid: string | null = null;

  novoLembrete = {
    situacao: '',
    medicamentos: [] as any [],
    usoContinuo: false,
    dataInicio: '',
    dias : null,
    dataFim: ''
  };

  quantidadeMedicamentos: number = 1;

  constructor(private authService: AuthService, private alertController: AlertController) {}

  ngOnInit() {
    onAuthStateChanged(this.authService['auth'], (user: User | null) => {
      if (user) this.uid = user.uid;
    });

    this.adicionarMedicamentos();

  }

  adicionarMedicamentos() {
    this.novoLembrete.medicamentos = [];
    for (let i = 0; i < this.quantidadeMedicamentos; i++) {
      this.novoLembrete.medicamentos.push({
        nome: '',
        vezesPorDia: 1,
        horarios: [''],
      });
    }
  }

  ajustarHorarios(med: any) {
    med.horarios = [];
    for (let i = 0; i < med.vezesPorDia; i++) {
      med.horarios.push('');
    }
  }

  calcularDataFim() {
    if (this.novoLembrete.usoContinuo) {
      this.novoLembrete.dataFim = '';
      return;
    }
    if (this.novoLembrete.dataInicio && this.novoLembrete.dias) {
      const inicio = new Date(this.novoLembrete.dataInicio);
      inicio.setDate(inicio.getDate() + this.novoLembrete.dias);
      this.novoLembrete.dataFim = inicio.toISOString().split('T')[0];
    }
  }

  formatarData(data: string) {
    if (!data) return '';
    const[ano, mes, dia] = data.split('-');
    return `${dia}/${mes}/${ano}` ;
  }


  async salvarLembrete() {
    if (!this.uid) {
      alert('Usuário não autenticado.');
      return;
    }

    if (!this.novoLembrete.situacao || this.novoLembrete.medicamentos.length === 0) {
      const alertErro = await this.alertController.create({
        header: 'Erro',
        message: 'Por favor, preencha todos os campos obrigatórios.',
        buttons: ['OK'],
      });
      await alertErro.present();
      return;
    }

    try {
      const docRef = doc(collection(this.authService['firestore'], 'users', this.uid, 'lembretes'));
      await setDoc(docRef, {
        ...this.novoLembrete,
        criadoEM: Timestamp.now(),
      });

      const alertSucesso = await this.alertController.create({
        header: 'Sucesso',
        message: 'Lembrete salvo com sucesso!',
        buttons: ['OK'],
      });
      await alertSucesso.present();

      this.novoLembrete = {
        situacao: '',
        medicamentos: [],
        usoContinuo: false,
        dataInicio: '',
        dias: null,
        dataFim: '',
      };
      this.quantidadeMedicamentos = 1;
      this.adicionarMedicamentos();

    } catch (error: any) {
      console.error('Erro ao salvar Lembrete: ' + error.message);
    }
    }
  }
