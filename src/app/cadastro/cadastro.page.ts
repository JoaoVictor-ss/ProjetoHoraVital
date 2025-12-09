import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonInput,
  IonInputPasswordToggle,
  IonButton,
  IonItem,
  IonImg,
  IonCard,
  IonIcon,
  IonLabel,
  IonSelectOption,
  IonButtons,
  IonBackButton
} from '@ionic/angular/standalone';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-cadastro',
  templateUrl: './cadastro.page.html',
  styleUrls: ['./cadastro.page.scss'],
  standalone: true,
  imports: [
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    CommonModule,
    FormsModule,
    IonInput,
    IonInputPasswordToggle,
    IonButton,
    IonItem,
    IonImg,
    IonCard,
    IonIcon,
    RouterLink,
    IonLabel,
    IonSelectOption,
    IonButtons,
    IonBackButton
  ],
})
export class CadastroPage implements OnInit {

  nome = '';
  email = '';
  cpf = '';
  altura = '';
  idade = '';
  peso = '';
  sexo = '';
  doencas = '';
  telefone = '';
  senha = '';
  confirmarSenha = '';

  constructor(private router: Router, private auth: AuthService) {}

  ngOnInit() {}

  // =====================================================
  // MÁSCARA CPF
  // =====================================================
  formatarCPF() {
    let valor = this.cpf.replace(/\D/g, '');

    if (valor.length > 11) valor = valor.substring(0, 11);

    if (valor.length <= 3) {
      this.cpf = valor;
    } else if (valor.length <= 6) {
      this.cpf = valor.replace(/(\d{3})(\d+)/, '$1.$2');
    } else if (valor.length <= 9) {
      this.cpf = valor.replace(/(\d{3})(\d{3})(\d+)/, '$1.$2.$3');
    } else {
      this.cpf = valor.replace(/(\d{3})(\d{3})(\d{3})(\d+)/, '$1.$2.$3-$4');
    }
  }

  // =====================================================
  // MÁSCARA TELEFONE
  // =====================================================
  formatarTelefone() {
    let valor = this.telefone.replace(/\D/g, '');

    if (valor.length > 11) valor = valor.substring(0, 11);

    if (valor.length <= 2) {
      this.telefone = `(${valor}`;
    } else if (valor.length <= 6) {
      this.telefone = valor.replace(/(\d{2})(\d+)/, '($1) $2');
    } else if (valor.length <= 10) {
      this.telefone = valor.replace(/(\d{2})(\d{4})(\d+)/, '($1) $2-$3');
    } else {
      this.telefone = valor.replace(/(\d{2})(\d{5})(\d+)/, '($1) $2-$3');
    }
  }

  // =====================================================
  // REGEX - VALIDAÇÃO CPF E TELEFONE
  // =====================================================

  validarCPF(cpf: string): boolean {
    const regexCPF = /^\d{3}\.\d{3}\.\d{3}-\d{2}$/;
    return regexCPF.test(cpf);
  }

  validarTelefone(telefone: string): boolean {
    const regexTel = /^\(\d{2}\)\s\d{4,5}-\d{4}$/;
    return regexTel.test(telefone);
  }

  // =====================================================
  // REGISTRAR
  // =====================================================
  async registrar() {

    // valida se há campos vazios
    if (
      !this.nome ||
      !this.email ||
      !this.cpf ||
      !this.altura ||
      !this.idade ||
      !this.peso ||
      !this.sexo ||
      !this.doencas ||
      !this.telefone ||
      !this.senha ||
      !this.confirmarSenha
    ) {
      alert('Preencha todos os campos obrigatórios!');
      return;
    }

    // valida senha
    if (this.senha !== this.confirmarSenha) {
      alert('As senhas não coincidem!');
      return;
    }

    // valida CPF
    if (!this.validarCPF(this.cpf)) {
      alert('CPF inválido! Use o formato 000.000.000-00');
      return;
    }

    // valida telefone
    if (!this.validarTelefone(this.telefone)) {
      alert('Telefone inválido! Use o formato (00) 90000-0000 ou (00) 0000-0000');
      return;
    }

    // se tudo estiver certo, registra
    try {
      await this.auth.register({
        nome: this.nome,
        email: this.email,
        cpf: this.cpf,
        altura: this.altura,
        idade: this.idade,
        peso: this.peso,
        sexo: this.sexo,
        doencas: this.doencas,
        telefone: this.telefone,
        senha: this.senha,
      });

      alert('Cadastro realizado com sucesso!');
      this.router.navigate(['/login']);
    } catch (err: any) {
      console.error('Erro completo Firebase:', err);
      console.error('Código do erro:', err.code);
      console.error('Mensagem do erro:', err.message);

      alert('Erro ao registrar: ' + err.code + ' - ' + err.message);
    }
  }
}
