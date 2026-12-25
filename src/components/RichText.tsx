import React from 'react';
import { StyleProp, Text, TextStyle } from 'react-native';

/** Renders <u>underlined</u> parts of question text as real underlines instead of raw tags. */
export function RichText({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  const parts = text.split(/(<u>.*?<\/u>)/gs);
  return (
    <Text style={style}>
      {parts.map((p, i) =>
        p.startsWith('<u>') ? (
          <Text key={i} style={{ textDecorationLine: 'underline', fontWeight: '800' }}>
            {p.replace(/<\/?u>/g, '')}
          </Text>
        ) : (
          p.replace(/<\/?[a-z][^>]*>/gi, '')
        )
      )}
    </Text>
  );
}
