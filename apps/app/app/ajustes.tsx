import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { BwFolha } from '../src/componentes/BwFolha';
import { Chave } from '../src/componentes/painel/pecas';
import { mudarAjustesDaMesa, useAjustesDaMesa } from '../src/dados/leitura';
import { tipo } from '../src/tema/tipografia';

/**
 * Os Ajustes da mesa: por ora, só a sessão de leitura. Iniciar à mão (RN-03.5d) e o comentário
 * ao fim (RN-03.33a). Meta diária, lembrete e conta chegam quando existirem.
 */
export default function Ajustes() {
  const ajustes = useAjustesDaMesa();
  return (
    <BwFolha kicker="Ajustes" titulo="A sessão de leitura" navegacao="ajustes">
      <View style={estilos.ficha}>
        <Chave
          rotulo="Iniciar a sessão à mão"
          ligado={ajustes.inicioManual}
          onMudar={(inicioManual) => mudarAjustesDaMesa({ inicioManual })}
        />
        <Text style={estilos.explica}>
          {ajustes.inicioManual
            ? 'O livro abre na página em que você parou, e ela só vira depois de tocar em Iniciar sessão. Antes disso, dá para consultar o sumário, a busca e os grifos sem contar nada.'
            : 'A sessão começa sozinha assim que você vira a página ou passa alguns segundos lendo.'}
        </Text>
      </View>
      <View style={estilos.ficha}>
        <Chave
          rotulo="Pedir um comentário ao encerrar"
          ligado={ajustes.pedirComentario}
          onMudar={(pedirComentario) => mudarAjustesDaMesa({ pedirComentario })}
        />
        <Text style={estilos.explica}>
          {ajustes.pedirComentario
            ? 'Ao encerrar uma leitura de mais de um minuto, um cartão pergunta como foi e deixa escrever algo. Sempre dá para pular.'
            : 'Nenhum cartão ao encerrar. Os comentários que já existem continuam na ficha de cada livro.'}
        </Text>
      </View>
      <Text style={estilos.nota}>Mudar uma chave vale a partir da próxima sessão.</Text>
    </BwFolha>
  );
}

const estilos = StyleSheet.create((theme) => ({
  ficha: {
    gap: theme.esp[2],
    paddingVertical: theme.esp[4],
    borderBottomWidth: 1,
    borderBottomColor: theme.sup.papel.borda,
  },
  explica: { ...tipo.corpo, color: theme.sup.papel.tintaFraca },
  nota: { ...tipo.microcopy, marginTop: theme.esp[5], color: theme.sup.papel.tintaFraca },
}));
